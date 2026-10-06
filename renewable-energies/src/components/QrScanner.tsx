'use client'

import React, { useEffect, useRef, useState, Component, ErrorInfo, ReactNode } from 'react'
import { Html5Qrcode } from 'html5-qrcode'
import {
  Camera,
  Upload,
  Keyboard,
  X,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react'

interface QrScannerProps {
  onScan: (result: string) => void
  onClose: () => void
}

/* Inner Error Boundary to guarantee the whole page never crashes */
class ScannerErrorBoundary extends Component<{ children: ReactNode; onManualScan: (val: string) => void; onClose: () => void }, { hasError: boolean }> {
  constructor(props: any) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('QR Scanner Error caught by boundary:', error, info)
  }
  render() {
    if (this.state.hasError) {
      return <ManualFallback onManualScan={this.props.onManualScan} onClose={this.props.onClose} />
    }
    return this.props.children
  }
}

function ManualFallback({ onManualScan, onClose }: { onManualScan: (val: string) => void; onClose: () => void }) {
  const [token, setToken] = useState('')
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-emerald-600" />
            Enter Product Code / Token
          </h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Camera stream could not start in this browser environment. Please enter or paste the product code below:
        </p>
        <form onSubmit={(e) => { e.preventDefault(); if (token.trim()) onManualScan(token.trim()) }} className="space-y-3">
          <input
            type="text"
            required
            autoFocus
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="e.g. HM-10023 or token UUID"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-slate-50 focus:bg-white focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-sm"
          >
            Submit Code
          </button>
        </form>
      </div>
    </div>
  )
}

function QrScannerInternal({ onScan, onClose }: QrScannerProps) {
  const [activeTab, setActiveTab] = useState<'camera' | 'photo' | 'manual'>('camera')
  const [error, setError] = useState<string | null>(null)
  const [started, setStarted] = useState(false)
  const [scanningFile, setScanningFile] = useState(false)
  const [manualCode, setManualCode] = useState('')
  const [containerId] = useState(() => `qr-scanner-box-${Math.random().toString(36).substring(2, 9)}`)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Check if camera stream is supported (requires HTTPS or localhost in modern mobile browsers)
  const hasLiveCamera = typeof window !== 'undefined' && !!navigator?.mediaDevices?.getUserMedia

  // Camera start / stop effect
  useEffect(() => {
    if (activeTab !== 'camera') {
      if (scannerRef.current) {
        try {
          if (scannerRef.current.getState() === 2) {
            scannerRef.current.stop().catch(() => {})
          }
        } catch {}
      }
      return
    }

    if (!hasLiveCamera) {
      setError('Live camera requires HTTPS or localhost. Switch to "Take Photo" or "Enter Code" below.')
      setActiveTab('photo')
      return
    }

    let isMounted = true
    setError(null)
    setStarted(false)

    // Delay slightly to ensure DOM element is mounted
    const timer = setTimeout(() => {
      if (!isMounted) return
      const element = document.getElementById(containerId)
      if (!element) return

      try {
        const scanner = new Html5Qrcode(containerId)
        scannerRef.current = scanner

        scanner
          .start(
            { facingMode: 'environment' },
            { fps: 10, qrbox: { width: 240, height: 240 } },
            (decodedText) => {
              if (!isMounted) return
              try {
                if (scanner.getState() === 2) {
                  scanner.stop().catch(() => {})
                }
              } catch {}
              onScan(decodedText)
            },
            () => {} // scan attempt failures are normal
          )
          .then(() => {
            if (isMounted) setStarted(true)
          })
          .catch((err) => {
            if (!isMounted) return
            console.warn('Camera start error:', err)
            setError('Camera permission denied or camera unavailable. Please snap a photo or enter code manually.')
          })
      } catch (err: any) {
        console.warn('Html5Qrcode initialization error:', err)
        setError('Camera initialization failed. Please use Photo or Manual mode.')
      }
    }, 150)

    return () => {
      isMounted = false
      clearTimeout(timer)
      if (scannerRef.current) {
        try {
          if (scannerRef.current.getState() === 2) {
            scannerRef.current.stop().catch(() => {})
          }
          scannerRef.current.clear()
        } catch {}
        scannerRef.current = null
      }
    }
  }, [activeTab, containerId, hasLiveCamera, onScan])

  // Handle Photo / File Scan (Native OS Camera or Gallery image)
  async function handleFileScan(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setScanningFile(true)
    setError(null)

    try {
      // Ensure we have a scanner instance for file scanning
      let scanner = scannerRef.current
      if (!scanner) {
        scanner = new Html5Qrcode(containerId)
        scannerRef.current = scanner
      }

      const decodedText = await scanner.scanFile(file, false)
      if (decodedText) {
        onScan(decodedText)
      } else {
        setError('No QR code detected in this photo. Please retake closer with clear lighting.')
      }
    } catch (err) {
      console.warn('File scan error:', err)
      setError('Could not decode QR code from this image. Please try retaking or enter code manually.')
    } finally {
      setScanningFile(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!manualCode.trim()) return
    onScan(manualCode.trim())
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 px-5 py-4 flex items-center justify-between text-white shrink-0">
          <div>
            <h2 className="font-bold text-base flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-300" />
              Scan QR / Verify Product
            </h2>
            <p className="text-emerald-100 text-xs mt-0.5">Camera, photo snap, or manual code</p>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/20 rounded-full p-1.5 transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab selection */}
        <div className="flex border-b border-slate-200 bg-slate-50 p-1.5 gap-1 shrink-0 text-xs font-semibold">
          <button
            type="button"
            onClick={() => { setError(null); setActiveTab('camera') }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'camera'
                ? 'bg-white text-emerald-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            Live Camera
          </button>
          <button
            type="button"
            onClick={() => { setError(null); setActiveTab('photo') }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'photo'
                ? 'bg-white text-emerald-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            Snap Photo
          </button>
          <button
            type="button"
            onClick={() => { setError(null); setActiveTab('manual') }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'manual'
                ? 'bg-white text-emerald-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5" />
            Manual
          </button>
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* TAB 1: LIVE CAMERA */}
          {activeTab === 'camera' && (
            <div className="space-y-3">
              <div className="relative bg-slate-950 rounded-2xl overflow-hidden min-h-[260px] flex items-center justify-center">
                {/* HTML5 QR Container */}
                <div id={containerId} className="w-full overflow-hidden" />

                {!started && !error && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400 bg-slate-950 p-4 text-center">
                    <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
                    <span className="text-xs">Initializing camera feed...</span>
                  </div>
                )}

                {started && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                    <div className="w-48 h-48 relative">
                      <span className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                      <span className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                      <span className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                      <span className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />
                    </div>
                  </div>
                )}
              </div>
              <p className="text-center text-[11px] text-slate-500">
                Hold product QR label steady inside the green frame
              </p>
            </div>
          )}

          {/* TAB 2: SNAP PHOTO / UPLOAD (Works on EVERY mobile over HTTP & HTTPS) */}
          {activeTab === 'photo' && (
            <div className="space-y-4 py-3">
              <div className="border-2 border-dashed border-emerald-200 bg-emerald-50/50 rounded-2xl p-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <Camera className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Snap QR Code with Phone Camera</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                    Take a photo using your phone&apos;s native camera app. Works seamlessly on any network.
                  </p>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileScan}
                  className="hidden"
                  id="qr-file-snap"
                />

                <label
                  htmlFor="qr-file-snap"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-md active:scale-95 cursor-pointer"
                >
                  {scanningFile ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing Image...
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4" />
                      Open Camera &amp; Take Photo
                    </>
                  )}
                </label>
              </div>

              {/* Invisible container for scanFile processing */}
              <div id={containerId} className="hidden" />
            </div>
          )}

          {/* TAB 3: MANUAL INPUT */}
          {activeTab === 'manual' && (
            <form onSubmit={handleManualSubmit} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Product QR Token / Serial String
                </label>
                <input
                  type="text"
                  required
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Paste or type product token..."
                  className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none font-mono"
                />
                <p className="text-[10.5px] text-slate-400">
                  Tip: Copy &amp; paste the token from the product inventory label.
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs cursor-pointer"
              >
                Submit &amp; Verify Code
              </button>
            </form>
          )}

          {/* Error notice */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">{error}</p>
                <div className="mt-1 flex gap-2">
                  {activeTab !== 'photo' && (
                    <button
                      type="button"
                      onClick={() => { setError(null); setActiveTab('photo') }}
                      className="underline font-bold text-emerald-700 hover:text-emerald-800"
                    >
                      Try Snap Photo
                    </button>
                  )}
                  {activeTab !== 'manual' && (
                    <button
                      type="button"
                      onClick={() => { setError(null); setActiveTab('manual') }}
                      className="underline font-bold text-emerald-700 hover:text-emerald-800"
                    >
                      Enter Code Manually
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span className="text-[11px]">Instant Token Verification</span>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

export default function QrScanner(props: QrScannerProps) {
  return (
    <ScannerErrorBoundary onManualScan={props.onScan} onClose={props.onClose}>
      <QrScannerInternal {...props} />
    </ScannerErrorBoundary>
  )
}
