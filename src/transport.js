// Review times are zero-based samples on a shared grid. An arbitrary source
// may use a different or variable frame rate, so these are not source indices.
function createTransport(a, b, onUpdate, onError) {
  const videos = [a, b]
  let frame = 0, count = 0, fps = 24, ready = false, playing = false
  let operation = 0, request = 0, duration = 0, pending, disposed = false
  let lastTime = 0, lastProgress = 0, startupTimer

  function publish() {
    onUpdate({ frame, count, fps, ready, playing })
  }

  function stop() {
    operation++
    clearTimeout(startupTimer)
    cancelAnimationFrame(request)
    playing = false
    for (const video of videos) {
      video.pause()
      video.playbackRate = 1
    }
  }

  function release() {
    stop()
    ready = false
    frame = count = 0
    if (pending) {
      clearTimeout(pending.timer)
      pending.reject(new DOMException('Review replaced', 'AbortError'))
      pending = null
    }
    for (const video of videos) {
      video.removeAttribute('src')
      video.load()
    }
  }

  function fail(error) {
    if (!pending && !ready) return
    const loading = pending
    if (loading) {
      clearTimeout(loading.timer)
      pending = null
    }
    release()
    publish()
    if (loading) loading.reject(error)
    else onError(error)
  }

  function checkMedia() {
    // Old media events may already be queued when a pair is replaced.
    if (videos.some(v => v.error)) {
      fail(Error('A clip could not be decoded. Try an H.264 MP4 or another supported video.'))
      return
    }
    if (!pending || !videos.every(v => v.readyState >= 2)) return
    if (!videos.every(v => v.videoWidth && v.videoHeight && Number.isFinite(v.duration) && v.duration > 0)) {
      fail(Error('Choose two video clips with a known duration.'))
      return
    }
    duration = Math.min(a.duration, b.duration)
    // Container duration can extend just beyond the last frame boundary.
    count = Math.max(1, Math.ceil(duration * fps - 0.001))
    ready = true
    clearTimeout(pending.timer)
    pending.resolve()
    pending = null
    publish()
  }

  function load(urlA, urlB, rate) {
    if (disposed) return Promise.reject(Error('Review closed.'))
    release()
    if (!Number.isFinite(rate) || rate <= 0) {
      publish()
      return Promise.reject(Error('Choose a positive review frame rate.'))
    }
    fps = rate
    publish()
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => fail(Error('Loading timed out. Try two shorter clips.')), 15000)
      pending = { resolve, reject, timer }
      for (const [i, video] of videos.entries()) {
        video.muted = true
        video.playsInline = true
        video.loop = false
        video.autoplay = false
        video.preload = 'auto'
        video.src = i ? urlB : urlA
        video.load()
      }
    })
  }

  function seek(index) {
    if (!ready || !Number.isFinite(index)) return
    stop()
    frame = Math.max(0, Math.min(count - 1, Math.round(index)))
    // Seek slightly inside the sample to avoid rounding to its predecessor.
    const start = frame / fps
    const time = frame === 0 ? 0 : start + Math.min(0.001, (duration - start) / 2)
    for (const video of videos) video.currentTime = time
    publish()
  }

  function pause() {
    if (playing) seek(Math.floor(a.currentTime * fps))
  }

  function finish() {
    if (playing && (a.ended || b.ended || a.currentTime >= duration)) seek(count - 1)
  }

  function tick() {
    if (!playing) return
    const time = a.currentTime
    if (time >= duration || a.ended || b.ended) return finish()
    if (time !== lastTime) {
      lastTime = time
      lastProgress = performance.now()
    }
    if (performance.now() - lastProgress > 5000 || a.paused || b.paused) {
      pause()
      onError(Error('Playback stopped. Press play to retry or step through the clips.'))
      return
    }
    // A is the playback clock. Ease small offsets and seek after a stall.
    const drift = time - b.currentTime
    if (!b.seeking) {
      if (Math.abs(drift) > Math.max(1.25 / fps, 0.05)) {
        b.playbackRate = 1
        b.currentTime = time
      } else {
        const rate = Math.abs(drift) < 0.005 ? 1 : 1 + Math.max(-0.08, Math.min(0.08, drift * 3))
        if (Math.abs(rate - b.playbackRate) > 0.001) b.playbackRate = rate
      }
    }
    const next = Math.min(count - 1, Math.floor(time * fps))
    request = requestAnimationFrame(tick)
    if (next !== frame) {
      frame = next
      publish()
    }
  }

  async function play() {
    if (!ready || playing) return
    if (frame === count - 1) seek(0)
    const token = ++operation
    playing = true
    publish()
    startupTimer = setTimeout(() => {
      if (operation === token) {
        pause()
        onError(Error('Playback timed out. Press play to retry or step through the clips.'))
      }
    }, 10000)
    try {
      await Promise.all(videos.map(video => video.play()))
    } catch {
      if (token === operation) {
        pause()
        onError(Error('Playback was blocked. Press play to retry or step through the clips.'))
      }
      return
    }
    if (token === operation) {
      clearTimeout(startupTimer)
      lastTime = a.currentTime
      lastProgress = performance.now()
      tick()
    }
  }

  function onVisibility() {
    if (document.hidden) pause()
  }

  const events = { loadeddata: checkMedia, canplay: checkMedia, error: checkMedia, ended: finish }
  for (const video of videos)
    for (const [event, handler] of Object.entries(events)) video.addEventListener(event, handler)
  document.addEventListener('visibilitychange', onVisibility)

  function dispose() {
    disposed = true
    release()
    for (const video of videos)
      for (const [event, handler] of Object.entries(events)) video.removeEventListener(event, handler)
    document.removeEventListener('visibilitychange', onVisibility)
  }

  return { load, play, pause, seek, step: delta => seek(frame + delta), dispose }
}
