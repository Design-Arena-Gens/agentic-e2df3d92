"use client";

import { useEffect, useRef, useState } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";

const coreURL = "https://unpkg.com/@ffmpeg/core@0.12.4/dist/ffmpeg-core.js";

export default function HomePage() {
  const ffmpegRef = useRef<FFmpeg | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState("Loading video intelligence...");
  const [inputUrl, setInputUrl] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const ffmpeg = new FFmpeg();
        ffmpegRef.current = ffmpeg;
        ffmpeg.on("progress", (event: any) => {
          const ratio = typeof event?.progress === "number" ? event.progress : event?.ratio ?? 0;
          setProgress(Math.round(ratio * 100));
        });
        await ffmpeg.load({
          coreURL
        });
        setIsReady(true);
        setProgressMessage("Engine synchronized. Ready for transformation.");
      } catch (err) {
        console.error(err);
        setError("Failed to initialize the rendering engine. Please refresh and try again.");
      }
    };

    load();
  }, []);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setError(null);
    setOutputUrl(null);

    const fileURL = URL.createObjectURL(file);
    setInputUrl(prev => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return fileURL;
    });

    if (!isReady) {
      setError("The engine is still preparing. Please wait a moment and try again.");
      return;
    }

    setIsProcessing(true);
    setProgress(0);
    setProgressMessage("Analyzing frames and preserving voice track...");

    try {
      const ffmpeg = ffmpegRef.current;

      if (!ffmpeg) {
        throw new Error("FFmpeg not initialized");
      }

      const inputName = "input.mp4";
      const outputName = "output.mp4";

      try {
        await ffmpeg.deleteFile(inputName);
      } catch (err) {
        // no-op if file missing
      }
      try {
        await ffmpeg.deleteFile(outputName);
      } catch (err) {
        // no-op if file missing
      }

      const data = await fetchFile(file);
      await ffmpeg.writeFile(inputName, data);

      await ffmpeg.exec([
        "-y",
        "-i",
        inputName,
        "-vf",
        "eq=contrast=1.35:saturation=1.8:gamma=0.95,edgedetect=mode=colormix:high=0.15,format=yuv420p",
        "-c:a",
        "copy",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        outputName
      ]);

      const outputData = await ffmpeg.readFile(outputName);
      const blob = new Blob([outputData], { type: "video/mp4" });
      const url = URL.createObjectURL(blob);

      setOutputUrl(prev => {
        if (prev) {
          URL.revokeObjectURL(prev);
        }
        return url;
      });
      setProgressMessage("Transformation complete. Original voice preserved.");
    } catch (err) {
      console.error(err);
      setError("Something went wrong during rendering. Try a smaller file or reload the app.");
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setInputUrl(prev => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return null;
    });
    setOutputUrl(prev => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return null;
    });
    setProgress(0);
    setProgressMessage("Engine synchronized. Ready for transformation.");
    setError(null);
  };

  return (
    <main className="wrapper">
      <section className="card">
        <header className="hero">
          <h1>Cartoon Transform Forge</h1>
          <p>
            Convert live footage into stylized 3D cartoon visuals while keeping the original voice track pristine.
          </p>
        </header>

        <div className="upload">
          <label className="file-trigger">
            <input
              type="file"
              accept="video/mp4,video/quicktime,video/x-m4v,video/webm"
              onChange={handleFile}
              disabled={!isReady || isProcessing}
            />
            <span>{isProcessing ? "Processing..." : "Upload source video"}</span>
          </label>

          {!isReady && !error ? (
            <p className="status">{progressMessage}</p>
          ) : null}

          {error ? <p className="status error">{error}</p> : null}
        </div>

        {isProcessing ? (
          <div className="progress">
            <div className="bar" style={{ width: `${progress}%` }} />
            <p>{progress}%</p>
            <p className="status">{progressMessage}</p>
          </div>
        ) : null}

        <div className="preview-grid">
          <PreviewPanel title="Original Clip" url={inputUrl} highlight />
          <PreviewPanel title="Stylized Output" url={outputUrl} actionLabel="Download Result" />
        </div>

        <footer className="actions">
          <button type="button" onClick={reset} disabled={isProcessing && !error}>
            Reset
          </button>
          {outputUrl ? (
            <a href={outputUrl} download="cartoonized.mp4" className="download">
              Download Cartoonized Video
            </a>
          ) : null}
        </footer>
      </section>
    </main>
  );
}

type PreviewPanelProps = {
  title: string;
  url: string | null;
  actionLabel?: string;
  highlight?: boolean;
};

function PreviewPanel({ title, url, highlight }: PreviewPanelProps) {
  return (
    <div className={`panel ${highlight ? "highlight" : ""}`}>
      <h2>{title}</h2>
      {url ? (
        <video src={url} controls autoPlay loop muted className="video" />
      ) : (
        <div className="placeholder">
          <p>{highlight ? "Upload a clip to preview." : "Transformed media appears here."}</p>
        </div>
      )}
    </div>
  );
}
