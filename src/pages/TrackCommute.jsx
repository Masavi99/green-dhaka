import { useEffect, useRef, useState } from 'react'
import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { auth, db } from '../firebase'
import './TrackCommute.css'

export default function TrackCommute() {
  const [tracking, setTracking] = useState(false)
  const [distance, setDistance] = useState(0)
  const [mode, setMode] = useState('walking')
  const [earnings, setEarnings] = useState(0)
  const [status, setStatus] = useState('Not tracking')
  const [startTime, setStartTime] = useState(null)

  const watchIdRef = useRef(null)
  const lastPosRef = useRef(null)

  // distance between two GPS points in KM
  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  // detect walking / cycling / vehicle from speed
  const detectMode = (speedKmh) => {
    if (speedKmh <= 7) return 'walking'
    if (speedKmh <= 25) return 'cycling'
    return 'vehicle'
  }

  const calculateReward = (distanceKm, currentMode) => {
    let rate = 0
    if (currentMode === 'walking') rate = 5
    if (currentMode === 'cycling') rate = 3

    const total = distanceKm * rate
    return Math.min(total, 50)
  }

  const calculateCO2Saved = (distanceKm) => {
    return distanceKm * 0.21
  }

  const resetTrip = () => {
    setDistance(0)
    setMode('walking')
    setEarnings(0)
    setStartTime(null)
    lastPosRef.current = null
  }

  const startCommute = () => {
    if (!navigator.geolocation) {
      setStatus('Geolocation is not supported in this browser')
      return
    }

    resetTrip()
    setTracking(true)
    setStartTime(Date.now())
    setStatus('Starting tracking...')
  }

  const stopCommute = async () => {
    setTracking(false)

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }

    if (distance < 0.5) {
      setStatus('Trip rejected: minimum 0.5 km required')
      alert('Trip too short to qualify. Minimum 0.5 km required.')
      return
    }

    const durationSec = startTime
      ? Math.floor((Date.now() - startTime) / 1000)
      : 0

    const co2Saved = calculateCO2Saved(distance)

    try {
      await addDoc(collection(db, 'trips'), {
        userId: auth.currentUser?.uid || 'anonymous',
        distance_km: Number(distance.toFixed(2)),
        mode,
        earnings_bdt: Number(earnings.toFixed(2)),
        co2_saved_kg: Number(co2Saved.toFixed(2)),
        duration_sec: durationSec,
        status: 'pending_verification',
        createdAt: serverTimestamp(),
      })

      setStatus('Trip saved successfully')
      alert('Trip saved successfully')
      resetTrip()
    } catch (error) {
      console.error('Save failed:', error)
      setStatus('Failed to save trip')
      alert('Failed to save trip')
    }
  }

  useEffect(() => {
    if (!tracking) return

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords
        const now = Date.now()

        // first GPS point
        if (!lastPosRef.current) {
          lastPosRef.current = {
            lat: latitude,
            lng: longitude,
            time: now,
          }
          setStatus('GPS locked. Start moving...')
          console.log('First position set:', { latitude, longitude, accuracy })
          return
        }

        const prev = lastPosRef.current
        const d = calculateDistance(prev.lat, prev.lng, latitude, longitude)
        const timeDiffSec = (now - prev.time) / 1000

        if (timeDiffSec <= 0) return

        const speedKmh = (d / timeDiffSec) * 3600
        const detectedMode = detectMode(speedKmh)

        console.log('GPS update:', {
          latitude,
          longitude,
          accuracy,
          distanceStepKm: d,
          timeDiffSec,
          speedKmh,
          detectedMode,
        })

        // ignore obvious GPS noise
        if (d < 0.005) {
          setStatus('Small movement ignored')
          return
        }

        // ignore huge jump
        if (d > 0.2) {
          setStatus('GPS jump ignored')
          return
        }

        // ignore vehicle speed
        if (detectedMode === 'vehicle') {
          setStatus('High speed detected - vehicle ignored')
          return
        }

        setMode(detectedMode)
        setDistance((prevDistance) => prevDistance + d)
        setStatus(`Tracking ${detectedMode}...`)

        lastPosRef.current = {
          lat: latitude,
          lng: longitude,
          time: now,
        }
      },
      (err) => {
        console.error('Geolocation error:', err.code, err.message)
        setStatus(`Location error: ${err.message}`)
      },
      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 10000,
      }
    )

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current)
        watchIdRef.current = null
      }
    }
  }, [tracking])

  useEffect(() => {
    setEarnings(calculateReward(distance, mode))
  }, [distance, mode])

return (
  <div className="page">
    <div className="card">
      <h1 className="title">Dhaka Green Commute</h1>
      <p className="status">{status}</p>

      <div className="stats">
        <div className="stat-box">
          <span className="label">Distance</span>
          <strong className="value">{distance.toFixed(2)} km</strong>
        </div>

        <div className="stat-box">
          <span className="label">Mode</span>
          <strong className="value">{mode}</strong>
        </div>

        <div className="stat-box">
          <span className="label">Earnings</span>
          <strong className="value-green">
            {earnings.toFixed(2)} BDT
          </strong>
        </div>

        <div className="stat-box">
          <span className="label">CO₂ Saved</span>
          <strong className="value">
            {calculateCO2Saved(distance).toFixed(2)} kg
          </strong>
        </div>
      </div>

      {!tracking ? (
        <button onClick={startCommute} className="start-btn">
          Start Commute
        </button>
      ) : (
        <button onClick={stopCommute} className="stop-btn">
          Stop & Claim
        </button>
      )}
    </div>
  </div>
)
}

