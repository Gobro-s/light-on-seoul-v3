"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { look } from "@/shared/ui";
import QRCode from "qrcode";
import s from "../artist.module.css";

/** 시민 화면 주소의 QR 그림과 링크 */
export function Qr({ path, label }: { path: string; label: string }) {
  const [src, setSrc] = useState("");
  const [url, setUrl] = useState(path);
  useEffect(() => {
    const full = window.location.origin + path;
    QRCode.toDataURL(full, { margin: 1, width: 224 }).then((d) => {
      setSrc(d);
      setUrl(full);
    });
  }, [path]);
  return (
    <div className={s.qr}>
      {src ? <Image src={src} alt={`${label} QR`} width={112} height={112} unoptimized /> : <span className={s.qrBlank} />}
      <div>
        <Link className={look.more} href={path}>{label}</Link>
        <span className={s.url}>{url}</span>
      </div>
    </div>
  );
}
