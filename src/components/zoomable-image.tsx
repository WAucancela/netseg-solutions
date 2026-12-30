"use client";

import { useRef } from "react";
import Image from "next/image";

export function ZoomableImage({
  src,
  alt,
  size,
  radius = 8,
}: {
  src: string;
  alt: string;
  size: number;
  radius?: number;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label={`Ver foto más grande de ${alt}`}
        style={{
          padding: 0,
          border: "none",
          background: "none",
          cursor: "zoom-in",
          flexShrink: 0,
          lineHeight: 0,
        }}
      >
        <Image
          src={src}
          alt=""
          width={size}
          height={size}
          style={{ borderRadius: radius, objectFit: "cover", border: "1px solid var(--border)", display: "block" }}
        />
      </button>
      <dialog
        ref={dialogRef}
        className="zoom-dialog"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogRef.current?.close();
        }}
      >
        <button type="button" className="zoom-dialog-close" onClick={() => dialogRef.current?.close()} aria-label="Cerrar">
          ×
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element -- tamaño intrínseco variable dentro de un modal; next/image no aporta aquí */}
        <img src={src} alt={alt} />
      </dialog>
    </>
  );
}
