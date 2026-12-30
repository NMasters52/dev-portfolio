---
title: Punch Lens
summary: Built as an offline-capable mobile field tool for my teammates and me to reliably capture job photos, add markup and notes, and export them as PDF documentation.
status: shipped
order: 1
role: Frontend Developer
tags:
  - React
  - TypeScript
  - Vite
  - Tailwind CSS
  - IndexedDB
  - pdf-lib
  - Web Workers
  - dnd-kit
  - Vercel
repositoryUrl: https://github.com/NMasters52/punch-lens
liveUrl: https://punch-lens.vercel.app
updatedAt: 2026-12-27
image:
  src: ../images/punch-lens-home.png
  alt: Punch Lens interface showing walk controls, an optional job or lot ID field, photo capacity counter, and capture actions.
---

## What it does

I built Punch Lens as an offline-capable field tool for my teammates and me during job walks. Once the app is open, you can take photos or import them from your camera roll, add an optional job or lot ID, write notes up to 200 characters per photo, and export a single 2x2 US Letter PDF to attach to a job jacket without needing a signal.

A walk holds up to 50 photos. You can reorder photos by dragging, add non-destructive markup with lines, arrows, circles, and text labels, park drafts to resume later, and reopen recent exports to make edits without losing the current walk. Everything runs on the device with no backend, accounts, or automatic uploads.

## How it works

The app is built with React, TypeScript, Vite, and Tailwind CSS, and deployed on Vercel. Before writing to IndexedDB, it decodes each photo, fixes orientation, and resizes it to a 1600 px long edge. Normalized JPEGs and metadata commit atomically as ArrayBuffers through a serialized save queue. The status bar only reports "Saved on this device" after IndexedDB commits the transaction, and a Web Lock keeps a second open tab read-only so two tabs cannot overwrite the same walk.

PDF generation runs off the main thread in an inline Web Worker using pdf-lib, fontkit, and a bundled DejaVu Sans font. Because the worker and font bundle into the app, capture, markup, persistence, and PDF export keep working if connectivity drops mid-walk. Drag reordering uses dnd-kit.

## Where it stands

Punch Lens is shipped and live on Vercel. It is deliberately browser-local, so you save exported PDFs to Files yourself instead of syncing them to a server.
