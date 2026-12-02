'use client';
/**
 * UnoolVisual — Product Story & "How We Tackled It" Showcase
 * Frames Unool through user friction solved and real workflow outcomes.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useReducedMotion } from 'framer-motion';
import Image from 'next/image';
import './UnoolVisual.css';

/* ─── Supported social & creator networks ───────────────── */
const PLATFORMS = [
  { name: 'LinkedIn', color: '#0A66C2', bg: 'rgba(10,102,194,0.14)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6z" /><rect x="2" y="9" width="4" height="12" /><circle cx="4" cy="4" r="2" /></svg> },
  { name: 'Threads', color: '#e7e7e7', bg: 'rgba(231,231,231,0.08)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M19.59 7.37a7.6 7.6 0 00-1.21-.88 8.86 8.86 0 00-4.08-1.07c-2.26-.07-4.3.6-5.75 2.08-1.44 1.46-2.14 3.55-2.03 5.95.1 2.14.9 3.95 2.27 5.09 1.37 1.14 3.2 1.65 5.37 1.47 1.56-.13 2.84-.64 3.75-1.5.74-.7 1.17-1.65 1.26-2.78.05-.62-.03-1.2-.22-1.73-.19-.52-.49-.99-.9-1.38-.41-.38-.92-.69-1.52-.91-.6-.22-1.3-.35-2.07-.38-.63-.03-1.17.04-1.6.19-.43.15-.76.4-.99.72-.22.33-.32.72-.28 1.14.04.4.19.73.44.98.25.25.6.42 1.02.49.42.07.9.05 1.4-.05.1-.02.19-.04.28-.06.09.26.11.55.07.86-.07.5-.32.9-.72 1.19-.4.28-.95.45-1.6.49-1.3.09-2.33-.25-3.08-.99-.75-.74-1.17-1.86-1.24-3.3-.07-1.56.32-2.86 1.14-3.76.82-.9 2.07-1.37 3.65-1.37h.17c1.26.04 2.35.42 3.12 1.09.08.07.16.14.23.22.4-.16.78-.3 1.14-.41zm.98-2.03C18.6 3.46 15.76 2 12.1 2 7.5 2 3.9 4.86 3.3 9.17c-.29 2.07.17 4.1 1.28 5.73 1.11 1.63 2.82 2.74 4.9 3.1-.38-.8-.59-1.72-.64-2.74-.01-.22-.01-.44 0-.67-.49-.12-.95-.3-1.37-.54a5.67 5.67 0 01-1.07-.82 5.6 5.6 0 01-.81-1.1 5.56 5.56 0 01-.47-1.33 5.6 5.6 0 01-.1-1.5c.1-1.84.82-3.4 2.1-4.52C8.4 4.65 10.1 4.08 12.1 4.08c2.1 0 3.88.68 5.07 1.9.3.31.56.65.78 1.01.5-.22 1.02-.4 1.56-.54.26-.06.52-.12.78-.16a7.6 7.6 0 00-.72-.95z" /></svg> },
  { name: 'Facebook Pages', color: '#1877F2', bg: 'rgba(24,119,242,0.14)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" /></svg> },
  { name: 'YouTube', color: '#FF0000', bg: 'rgba(255,0,0,0.12)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M22.54 6.42a2.78 2.78 0 00-1.95-1.97C18.88 4 12 4 12 4s-6.88 0-8.59.46A2.78 2.78 0 001.46 6.42 29 29 0 001 12a29 29 0 00.46 5.58A2.78 2.78 0 003.41 19.6C5.12 20 12 20 12 20s6.88 0 8.59-.45a2.78 2.78 0 001.95-1.95A29 29 0 0023 12a29 29 0 00-.46-5.58z" /><polygon fill="#fff" points="9.75,15.02 15.5,12 9.75,8.98 9.75,15.02" /></svg> },
  { name: 'Bluesky', color: '#0085FF', bg: 'rgba(0,133,255,0.14)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026z" /></svg> },
  { name: 'Mastodon', color: '#6364FF', bg: 'rgba(99,100,255,0.14)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M23.268 5.313c-.35-2.578-2.617-4.61-5.304-5.004C17.51.242 15.792 0 11.813 0h-.03c-3.98 0-4.835.242-5.288.309C3.882.692 1.496 2.518.917 5.127.64 6.412.61 7.837.661 9.143c.074 1.874.088 3.745.26 5.611.118 1.24.325 2.47.62 3.68.55 2.237 2.777 4.098 4.96 4.857 2.336.792 4.849.923 7.256.38.265-.061.527-.132.786-.213.585-.184 1.27-.39 1.774-.753a.057.057 0 00.023-.043v-1.809a.052.052 0 00-.02-.041.053.053 0 00-.046-.01 20.282 20.282 0 01-4.709.545c-2.73 0-3.463-1.284-3.674-1.818a5.593 5.593 0 01-.319-1.433.053.053 0 01.066-.054c1.517.363 3.072.546 4.632.546.376 0 .75 0 1.125-.01 1.57-.044 3.224-.124 4.768-.422.038-.008.077-.015.11-.024 2.435-.464 4.753-1.92 4.989-5.604.008-.145.03-1.52.03-1.67.002-.512.167-3.63-.024-5.545zm-3.748 9.195h-2.561V8.29c0-1.309-.55-1.976-1.67-1.976-1.23 0-1.846.79-1.846 2.35v3.403h-2.546V8.663c0-1.56-.617-2.35-1.848-2.35-1.112 0-1.668.668-1.67 1.977v6.218H4.822V8.102c0-1.31.337-2.35 1.011-3.12.696-.77 1.608-1.164 2.74-1.164 1.311 0 2.302.5 2.962 1.498l.638 1.06.638-1.06c.66-.999 1.65-1.498 2.96-1.498 1.13 0 2.043.395 2.74 1.164.675.77 1.012 1.81 1.012 3.12z" /></svg> },
  { name: 'Slack', color: '#E01E5A', bg: 'rgba(224,30,90,0.12)', icon: <svg viewBox="0 0 24 24" width="14" height="14"><path fill="#E01E5A" d="M5.042 15.165a2.528 2.528 0 01-2.52 2.523A2.528 2.528 0 010 15.165a2.527 2.527 0 012.522-2.52h2.52v2.52zm1.271 0a2.527 2.527 0 012.521-2.52 2.527 2.527 0 012.521 2.52v6.313A2.528 2.528 0 018.834 24a2.528 2.528 0 01-2.521-2.522v-6.313z" /><path fill="#36C5F0" d="M8.834 5.042a2.528 2.528 0 01-2.521-2.52A2.528 2.528 0 018.834 0a2.528 2.528 0 012.521 2.522v2.52H8.834zm0 1.271a2.528 2.528 0 012.521 2.521 2.528 2.528 0 01-2.521 2.521H2.522A2.528 2.528 0 010 8.834a2.528 2.528 0 012.522-2.521h6.312z" /><path fill="#2EB67D" d="M18.956 8.834a2.528 2.528 0 012.522-2.521A2.528 2.528 0 0124 8.834a2.528 2.528 0 01-2.522 2.521h-2.522V8.834zm-1.268 0a2.528 2.528 0 01-2.523 2.521 2.527 2.527 0 01-2.52-2.521V2.522A2.527 2.527 0 0115.165 0a2.528 2.528 0 012.523 2.522v6.312z" /><path fill="#ECB22E" d="M15.165 18.956a2.528 2.528 0 012.523 2.522A2.528 2.528 0 0115.165 24a2.527 2.527 0 01-2.52-2.522v-2.522h2.52zm0-1.268a2.527 2.527 0 01-2.52-2.523 2.526 2.526 0 012.52-2.52h6.313A2.527 2.527 0 0124 15.165a2.528 2.528 0 01-2.522 2.523h-6.313z" /></svg> },
  { name: 'Telegram', color: '#26A5E4', bg: 'rgba(38,165,228,0.12)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M11.944 0A12 12 0 000 12a12 12 0 0012 12 12 12 0 0012-12A12 12 0 0012 0a12 12 0 00-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 01.171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" /></svg> },
  { name: 'Dribbble', color: '#EA4C89', bg: 'rgba(234,76,137,0.12)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm10.12-10.358c-.35-.11-3.17-.953-6.384-.438 1.34 3.684 1.887 6.684 1.992 7.308 2.3-1.555 3.936-4.02 4.395-6.87zm-6.115 7.808c-.153-.9-.75-4.032-2.19-7.77l-.066.02c-5.79 2.015-7.86 6.025-8.04 6.4 1.73 1.358 3.92 2.166 6.29 2.166 1.42 0 2.77-.29 4-.816zm-11.62-2.073c.232-.4 3.045-5.055 8.332-6.765.135-.045.27-.084.405-.12-.26-.585-.54-1.167-.832-1.74C7.17 11.775 2.206 11.71 1.756 11.7l-.004.312c0 2.633.998 5.037 2.634 6.855zm-2.42-8.955c.46.008 4.683.026 9.477-1.248-1.698-3.018-3.53-5.558-3.8-5.928-2.868 1.35-5.01 3.99-5.676 7.176zM9.6 2.052c.282.38 2.145 2.914 3.822 6 3.645-1.365 5.19-3.44 5.373-3.702-1.81-1.61-4.19-2.586-6.795-2.586-.477 0-.946.05-1.4.288zm10.335 3.483c-.218.29-1.935 2.493-5.724 4.04.24.49.47.985.68 1.486.08.18.15.36.22.53 3.41-.43 6.8.26 7.14.33-.02-2.42-.88-4.64-2.31-6.386z" /></svg> },
  { name: 'Kick', color: '#53FC18', bg: 'rgba(83,252,24,0.10)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M3 2h6v5h2V4h3V2h7v6h-3v2h-2v4h2v2h3v6h-7v-2h-3v-3H9v5H3V2z" /></svg> },
  { name: 'X (Twitter)', color: '#e7e7e7', bg: 'rgba(231,231,231,0.08)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.911-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg> },
  { name: 'Instagram', color: '#E1306C', bg: 'rgba(225,48,108,0.14)', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="14" height="14"><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg> },
  { name: 'Pinterest', color: '#E60023', bg: 'rgba(230,0,35,0.12)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 01.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" /></svg> },
  { name: 'Reddit', color: '#FF4500', bg: 'rgba(255,69,0,0.12)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><circle cx="12" cy="12" r="10" opacity=".45" /><path d="M18.09 9.52c-.3 0-.58.09-.8.23a7.38 7.38 0 00-4.09-1.3l.7-3.3 2.27.5c0 .6.5 1.1 1.1 1.1.6 0 1.1-.5 1.1-1.1 0-.6-.5-1.1-1.1-1.1a1.1 1.1 0 00-1 .67l-2.53-.56a.2.2 0 00-.24.14l-.78 3.66c-1.6.07-3.04.56-4.08 1.3a2.09 2.09 0 00-.8-.24c-.83 0-1.5.67-1.5 1.5 0 .56.31 1.04.76 1.3v.1c0 2.3 2.68 4.17 5.98 4.17s5.98-1.87 5.98-4.18v-.1c.45-.25.76-.73.76-1.3 0-.82-.67-1.49-1.5-1.49zm-9.78 2a1.1 1.1 0 112.2 0 1.1 1.1 0 01-2.2 0zm6.14 2.9c-.62.62-1.6.92-2.95.92-1.35 0-2.33-.3-2.95-.92a.33.33 0 010-.46.33.33 0 01.47 0c.47.47 1.3.7 2.48.7 1.18 0 2.01-.23 2.48-.7a.33.33 0 01.47.46zm-.22-1.8a1.1 1.1 0 110-2.2 1.1 1.1 0 010 2.2z" /></svg> },
  { name: 'Twitch', color: '#9146FF', bg: 'rgba(145,70,255,0.14)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z" /></svg> },
  { name: 'Discord', color: '#5865F2', bg: 'rgba(88,101,242,0.14)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" /></svg> },
  { name: 'Skool', color: '#F5C518', bg: 'rgba(245,197,24,0.12)', icon: <svg viewBox="0 0 24 24" width="14" height="14"><rect x="2" y="2" width="20" height="20" rx="5" fill="#F5C518" /><text x="12" y="16" textAnchor="middle" fontSize="11" fontWeight="800" fontFamily="sans-serif" fill="#111">sk</text></svg> },
  { name: 'Whop', color: '#FF6243', bg: 'rgba(255,98,67,0.12)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M2.5 5.5L8.2 18.5h3.1l2.7-6.1 2.7 6.1h3.1L21.5 5.5h-3.6l-1.9 6.3-2.6-6.3h-2.8l-2.6 6.3-1.9-6.3H2.5z" /></svg> },
  { name: 'Farcaster', color: '#855DCD', bg: 'rgba(133,93,205,0.14)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M4 3h16v3h2v3h-2v12h-3.5v-7.5a4.5 4.5 0 00-9 0V21H4V9H2V6h2V3z" /></svg> },
  { name: 'MeWe', color: '#8AB4F8', bg: 'rgba(138,180,248,0.12)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M12 2C6.48 2 2 6.03 2 11c0 2.77 1.38 5.25 3.55 6.91L4.5 22l4.38-2.02c.99.27 2.04.42 3.12.42 5.52 0 10-4.03 10-9S17.52 2 12 2zm3.2 12h-1.7l-1.5-4.3L10.5 14H8.8L7.2 8.2h1.7l.85 3.8 1.4-3.8h1.7l1.4 3.8.85-3.8h1.7L15.2 14z" /></svg> },
  { name: 'Nostr', color: '#A855F7', bg: 'rgba(168,85,247,0.14)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M14.5 3C11 3 9 5.5 9 9v3.5c-2.5.4-4 2-4 4.5v4h3v-4c0-1.1.9-2 2-2h4c1.7 0 3-1.3 3-3V7.5L19.5 6 17 5c-.6-1.2-1.4-2-2.5-2zm.5 4.5a1 1 0 110-2 1 1 0 010 2z" /></svg> },
  { name: 'Medium', color: '#e7e7e7', bg: 'rgba(231,231,231,0.08)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M13.54 12a6.8 6.8 0 01-6.77 6.82A6.8 6.8 0 010 12a6.8 6.8 0 016.77-6.82A6.8 6.8 0 0113.54 12zM20.96 12c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z" /></svg> },
  { name: 'Lemmy', color: '#00BC8C', bg: 'rgba(0,188,140,0.12)', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="14" height="14"><circle cx="8" cy="7" r="3" /><circle cx="16" cy="7" r="3" /><ellipse cx="12" cy="14" rx="7" ry="5.5" /><circle cx="10" cy="13" r="0.8" fill="currentColor" /><circle cx="14" cy="13" r="0.8" fill="currentColor" /></svg> },
  { name: 'Listmonk', color: '#3B82F6', bg: 'rgba(59,130,246,0.14)', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" width="14" height="14"><circle cx="12" cy="12" r="7.5" /></svg> },
  { name: 'Hashnode', color: '#2962FF', bg: 'rgba(41,98,255,0.14)', icon: <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><path d="M22.35 8.02l-6.37-6.37a5.63 5.63 0 00-7.96 0L1.65 8.02a5.63 5.63 0 000 7.96l6.37 6.37a5.63 5.63 0 007.96 0l6.37-6.37a5.63 5.63 0 000-7.96zM12 15.6A3.6 3.6 0 1115.6 12 3.6 3.6 0 0112 15.6z" /></svg> },
  { name: 'DEV Community', color: '#e7e7e7', bg: 'rgba(231,231,231,0.08)', icon: <svg viewBox="0 0 24 24" width="14" height="14"><rect x="1.5" y="4" width="21" height="16" rx="3" fill="currentColor" /><text x="12" y="15.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fontFamily="sans-serif" fill="#060a2e">DEV</text></svg> },
];

interface WalkthroughSpec { label: string; value: string; }

interface Feature {
  id: string;
  label: string;
  moduleTag: string;
  outcomeBadge: string;
  steps: string[];
  specs: WalkthroughSpec[];
  icon: React.ReactNode;
  visual: React.ReactNode;
  desc: string;
}

function CaseWalkthroughCard({
  moduleTag,
  outcomeBadge,
  steps,
  specs,
  children,
}: {
  moduleTag: string;
  outcomeBadge: string;
  steps: string[];
  specs: WalkthroughSpec[];
  children: React.ReactNode;
}) {
  return (
    <div className="uvav2-arch">
      {/* Top challenge header */}
      <div className="uvav2-arch__head">
        <span className="uvav2-arch__tag">{moduleTag}</span>
        <span className="uvav2-arch__badge">{outcomeBadge}</span>
      </div>

      {/* Product workflow flow */}
      <div className="uvav2-arch__pipeline">
        {steps.map((step, i) => (
          <React.Fragment key={step}>
            <span
              className="uvav2-arch__node"
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              {step}
            </span>
            {i < steps.length - 1 && (
              <span className="uvav2-arch__arrow" aria-hidden="true">→</span>
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Live product workflow visual */}
      <div className="uvav2-arch__stage">{children}</div>

      {/* Friction -> How We Tackled It -> Outcome strip */}
      <div className="uvav2-arch__specs">
        {specs.map((s) => (
          <div key={s.label} className="uvav2-arch__spec">
            <span className="uvav2-arch__spec-k">{s.label}</span>
            <span className="uvav2-arch__spec-v">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function PublishStage() {
  const rows = [
    { p: 'Instagram', detail: 'Carousel & Reels', c: '#E1306C', w: '100%', delay: '0s' },
    { p: 'LinkedIn', detail: 'Long-Form & Tags', c: '#f3d58d', w: '88%', delay: '0.2s' },
    { p: 'X & Threads', detail: 'Auto-Split Thread', c: '#e7e7e7', w: '74%', delay: '0.4s' },
    { p: 'YouTube & More', detail: 'Format Matched', c: '#c084fc', w: '92%', delay: '0.6s' },
  ];
  return (
    <div className="uvav2-publish">
      {rows.map((r) => (
        <div key={r.p} className="uvav2-publish__row" style={{ '--row-delay': r.delay, '--row-color': r.c } as React.CSSProperties}>
          <span className="uvav2-publish__label">{r.p}</span>
          <div className="uvav2-publish__track"><div className="uvav2-publish__fill" style={{ width: r.w }} /></div>
          <span className="uvav2-publish__proto">{r.detail}</span>
          <span className="uvav2-publish__check">Live</span>
        </div>
      ))}
    </div>
  );
}

function ScheduleStage() {
  const jobs = [
    { t: '+00m · LinkedIn', meta: 'Primary launch post', delay: '0s' },
    { t: '+14m · X & Threads', meta: 'Natural pacing gap', delay: '0.18s' },
    { t: '+90s · First Comment', meta: 'Follow-up link & CTA', delay: '0.36s' },
  ];
  return (
    <div className="uvav2-schedule">
      <div className="uvav2-clock">
        <div className="uvav2-clock__ring" />
        <div className="uvav2-clock__hand uvav2-clock__hand--h" />
        <div className="uvav2-clock__hand uvav2-clock__hand--m" />
        <div className="uvav2-clock__dot" />
      </div>
      <div className="uvav2-queue">
        {jobs.map((j) => (
          <div key={j.t} className="uvav2-queue__item" style={{ animationDelay: j.delay }}>
            <span className="uvav2-queue__dot" />
            <span className="uvav2-queue__time">{j.t}</span>
            <span className="uvav2-queue__meta">{j.meta}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AutomateStage() {
  return (
    <div className="uvav2-auto">
      <div className="uvav2-auto__thread">
        <div className="uvav2-auto__msg uvav2-auto__msg--in" style={{ '--msg-delay': '0s' } as React.CSSProperties}>
          <span className="uvav2-auto__avatar">DM</span>
          <div className="uvav2-auto__bubble uvav2-auto__bubble--in">
            <span className="uvav2-auto__from">@rohan_studio · 3 quick messages grouped</span>
            Do you support custom domains and scheduled first comments?
          </div>
        </div>
        <div className="uvav2-auto__msg uvav2-auto__msg--ai" style={{ '--msg-delay': '0.4s' } as React.CSSProperties}>
          <div className="uvav2-auto__bubble uvav2-auto__bubble--ai">
            <span className="uvav2-auto__ai-tag">✦ Brand-Verified Reply · High-Intent Lead</span>
            Yes—custom domains connect cleanly and first comments post right after launch. Want the setup guide?
          </div>
        </div>
      </div>
    </div>
  );
}

function MagicLinkStage() {
  const links = [
    { label: 'GitHub', color: '#c8c8c8' },
    { label: 'LinkedIn', color: '#0A66C2' },
    { label: 'Instagram', color: '#E1306C' },
    { label: 'Facebook', color: '#1877F2' },
  ];
  return (
    <div className="uvav2-magic">
      <div className="uvav2-magic__card">
        <div className="uvav2-magic__header">
          <div className="uvav2-magic__avatar-wrap">
            <div className="uvav2-magic__avatar">N</div>
            <div className="uvav2-magic__avatar-ring" />
          </div>
          <div className="uvav2-magic__identity">
            <span className="uvav2-magic__name">Nadia</span>
            <span className="uvav2-magic__role">Product Lead · Pixenox</span>
          </div>
          <div className="uvav2-magic__pill">
            <span className="uvav2-magic__cursor" />
            <span className="uvav2-magic__grey">unool.co/</span>
            <span className="uvav2-magic__handle">nadia</span>
          </div>
        </div>
        <p className="uvav2-magic__tagline">Your brand, your domain · Portfolio, links &amp; direct lead capture</p>
        <div className="uvav2-magic__footer">
          <div className="uvav2-magic__links">
            {links.map((l, i) => (
              <span key={l.label} className="uvav2-magic__link" style={{ '--link-color': l.color, animationDelay: `${0.3 + i * 0.08}s` } as React.CSSProperties}>
                <span className="uvav2-magic__dot" style={{ background: l.color }} />
                {l.label}
              </span>
            ))}
          </div>
          <span className="uvav2-magic__cta">Contact →</span>
        </div>
      </div>
    </div>
  );
}

function InsightsStage() {
  const metrics = [
    { label: 'Reach', value: '247K', pct: '72%', delta: 'Steady Growth' },
    { label: 'Views', value: '1.2M', pct: '90%', delta: '+31% This Month' },
    { label: 'Likes', value: '84K', pct: '56%', delta: 'Top Hook · 8.6' },
  ];
  return (
    <div className="uvav2-insights">
      {metrics.map((m, i) => (
        <div key={m.label} className="uvav2-ins__row" style={{ '--ins-delay': `${i * 0.12}s` } as React.CSSProperties}>
          <span className="uvav2-ins__label">{m.label}</span>
          <div className="uvav2-ins__track">
            <div className="uvav2-ins__bar-fill" style={{ '--ins-pct': m.pct, '--ins-delay': `${i * 0.12}s` } as React.CSSProperties} />
          </div>
          <span className="uvav2-ins__value">{m.value}</span>
          <span className="uvav2-ins__trend">{m.delta}</span>
        </div>
      ))}
      <div className="uvav2-ins__tip">
        What&apos;s working: Tue/Thu short-form hooks outperform link-only posts by 2.8×
      </div>
    </div>
  );
}

const FEATURES: Feature[] = [
  {
    id: 'publish',
    label: 'Publish',
    moduleTag: '01 · Cross-Channel Publishing',
    outcomeBadge: '1 Draft → Every Feed',
    steps: ['Write Once', 'Auto-Fit Format', 'Launch Everywhere'],
    specs: [
      { label: 'The Friction', value: 'Rebuilding posts per app' },
      { label: 'How We Tackled It', value: 'Auto-fits copy & media' },
      { label: 'Outcome', value: 'Hours saved each launch' },
    ],
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15"><path d="M22 2L11 13" /><path d="M22 2L15 22L11 13L2 9L22 2Z" /></svg>,
    visual: <PublishStage />,
    desc: 'Teams spent hours resizing media and trimming copy for each platform. We built one composer that automatically tailors every post to fit each network.',
  },
  {
    id: 'schedule',
    label: 'Schedule',
    moduleTag: '02 · Natural Campaign Pacing',
    outcomeBadge: 'Human Timing · Follow-Ups',
    steps: ['Plan Campaign', 'Stagger Windows', 'Auto First Comment'],
    specs: [
      { label: 'The Friction', value: 'Robotic :00 blast fatigue' },
      { label: 'How We Tackled It', value: 'Natural staggered pacing' },
      { label: 'Outcome', value: 'Better reach, zero spam feel' },
    ],
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>,
    visual: <ScheduleStage />,
    desc: 'Top-of-the-hour blasts look automated and hurt reach. We tackled it with staggered multi-day releases and timed first-comment follow-ups.',
  },
  {
    id: 'automate',
    label: 'Automate',
    moduleTag: '03 · Smart Inbox & DM Triage',
    outcomeBadge: 'On-Brand · Fact-Checked',
    steps: ['Incoming DMs', 'Group Context', 'Verify Brand Facts', 'Safe Reply'],
    specs: [
      { label: 'The Friction', value: 'Missed or robotic DM replies' },
      { label: 'How We Tackled It', value: 'Grouped chat + brand check' },
      { label: 'Outcome', value: 'Faster leads, zero guesswork' },
    ],
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15"><path d="M12 2L2 7L12 12L22 7L12 2Z" /><path d="M2 17L12 22L22 17" /><path d="M2 12L12 17L22 12" /></svg>,
    visual: <AutomateStage />,
    desc: 'Rapid back-to-back DMs used to trigger fragmented bot replies. Unool groups consecutive messages into one thread and verifies every answer against your brand facts.',
  },
  {
    id: 'magic',
    label: 'One Link',
    moduleTag: '04 · Custom-Domain Creator Hub',
    outcomeBadge: 'Your Domain · Instant Load',
    steps: ['Connect Domain', 'Pick Layout', 'Showcase Work', 'Capture Leads'],
    specs: [
      { label: 'The Friction', value: 'Generic link-in-bio pages' },
      { label: 'How We Tackled It', value: 'Own-domain hub + 14 layouts' },
      { label: 'Outcome', value: 'Branded hub that converts' },
    ],
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" /></svg>,
    visual: <MagicLinkStage />,
    desc: 'Creators shouldn’t send followers to generic third-party link lists. We made launching a fast, custom-domain showcase with direct contact routing effortless.',
  },
  {
    id: 'insights',
    label: 'Insights',
    moduleTag: '05 · Clear Growth Signals',
    outcomeBadge: 'Unified Metrics · What Works',
    steps: ['All Channels', 'Unify Metrics', 'Spot Top Hooks', 'Best Time to Post'],
    specs: [
      { label: 'The Friction', value: 'Scattered vanity dashboards' },
      { label: 'How We Tackled It', value: 'Cross-channel signal scoring' },
      { label: 'Outcome', value: 'Clear actions, not noise' },
    ],
    icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>,
    visual: <InsightsStage />,
    desc: 'Jumping between five analytics tabs hides what actually drives growth. We unified channel metrics into clear signals showing which hooks and windows perform best.',
  },
];

/* ─── Main component ─────────────────────────────────── */
export default function UnoolVisual() {
  const reduced = useReducedMotion() ?? false;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  const startCycle = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      if (pausedRef.current) return;
      setActive((p) => (p + 1) % FEATURES.length);
    }, 4200);
  }, []);

  useEffect(() => {
    if (!reduced) startCycle();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [reduced, startCycle]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && pausedRef.current) {
        pausedRef.current = false; setPaused(false); startCycle();
      }
    }, { threshold: 0.05 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [startCycle]);

  const handlePick = useCallback((i: number) => {
    setActive(i); pausedRef.current = true; setPaused(true);
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const feat = FEATURES[active];
  const marqueeItems = [...PLATFORMS, ...PLATFORMS];

  return (
    <div ref={rootRef} className="uv3v2-root" aria-label="Unool product story and workflow showcase">

      {/* ══ TAB NAV ══ */}
      <nav className="uv3v2-nav" role="tablist" aria-label="Unool product workflows">
        {FEATURES.map((f, i) => (
          <button key={f.id} type="button" role="tab" aria-selected={i === active}
            className={`uv3v2-nav__btn${i === active ? ' is-active' : ''}${paused && i === active ? ' is-paused' : ''}`}
            onClick={() => handlePick(i)}
          >
            <span className="uv3v2-nav__icon" aria-hidden="true">{f.icon}</span>
            {f.label}
            {i === active && !paused && !reduced && (
              <span className="uv3v2-nav__bar" key={`${f.id}-bar`} aria-hidden="true" />
            )}
          </button>
        ))}
        {paused && <span className="uv3v2-nav__hint" aria-live="polite">⏸ scroll to resume</span>}
      </nav>

      {/* ══ Main content area ══ */}
      <div className="uv3v2-body">

        {/* LEFT (30% problem framing + how we tackled it) */}
        <div className="uv3v2-text">
          <h2 className="uv3v2-title">Unool <em>Creator &amp; Growth Platform</em></h2>
          <p className="uv3v2-desc">
            Creators and growth teams were losing hours jumping between rigid schedulers, chaotic DMs,
            and generic link tools. So we built one calm workspace that adapts every post, paces launches
            naturally, and turns profile traffic into leads.
          </p>
          <div className="uv3v2-tackled" aria-label="How we tackled it">
            <span className="uv3v2-tackled__eyebrow">How we tackled it</span>
            <ul className="uv3v2-tackled__list">
              <li>
                <strong>Write once:</strong> Auto-fits copy &amp; media per network
              </li>
              <li>
                <strong>Human cadence:</strong> Natural pacing &amp; brand-checked DMs
              </li>
              <li>
                <strong>Owned hub:</strong> Custom-domain links &amp; clear signals
              </li>
            </ul>
          </div>
        </div>

        {/* RIGHT (70% interactive workflow walkthrough + Unool logo watermark) */}
        <div className="uv3v2-visual">
          <div className="uv3v2-logo-wrap" aria-hidden="true">
            <Image
              src="/unool-logo.png"
              alt=""
              width={260}
              height={260}
              className="uv3v2-logo"
              style={{ width: '100%', height: 'auto', maxWidth: 260 }}
              priority={false}
            />
          </div>

          <div className="uv3v2-anim" key={feat.id}>
            <CaseWalkthroughCard
              moduleTag={feat.moduleTag}
              outcomeBadge={feat.outcomeBadge}
              steps={feat.steps}
              specs={feat.specs}
            >
              {feat.visual}
            </CaseWalkthroughCard>
          </div>
          <p className="uv3v2-feat-desc">{feat.desc}</p>
        </div>
      </div>

      {/* ══ PLATFORM MARQUEE ══ */}
      <div className="uv3v2-marquee-wrap" aria-label="Supported platforms">
        <div className="uv3v2-marquee">
          <div className={`uv3v2-marquee__track${reduced ? ' no-anim' : ''}`}>
            {marqueeItems.map((p, idx) => (
              <span
                key={`${p.name}-${idx}`}
                className="uv3v2-platform"
                style={{ '--p-color': p.color, '--p-bg': p.bg } as React.CSSProperties}
                title={p.name}
              >
                <span className="uv3v2-platform__icon" style={{ color: p.color }}>{p.icon}</span>
                <span className="uv3v2-platform__name">{p.name}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
