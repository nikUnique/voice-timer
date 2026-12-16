package com.commitnobug.voice_timer

import com.facebook.react.bridge.*

class LogcatModule(ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName() = "Logcat"
  @ReactMethod
  fun getLogs(maxLines: Int, minLevel: String, promise: Promise) {
      // if (!BuildConfig.LOGS_ENABLED) { promise.resolve(""); return }
      Thread {
          try {
              // No --pid filter: unprivileged logcat only returns this
              // app's own logs anyway, and dropping the pid filter keeps
              // the previous process's lines visible after a restart
              // (a crash changes the pid, so --pid=<new pid> hid them).
              val proc = Runtime.getRuntime().exec(
                  arrayOf(
                      "logcat", "-d", "-v", "time",
                      "-t", maxLines.toString(),
                      "*:$minLevel"
                  )
              )
              promise.resolve(proc.inputStream.bufferedReader().use { it.readText() })
          } catch (e: Exception) {
              promise.reject("LOGCAT_ERROR", e)
          }
      }.start()
  }

  @ReactMethod
  fun getCrashLogs(maxLines: Int, promise: Promise) {
      Thread {
          try {
              // The crash buffer survives process death and holds the
              // FATAL EXCEPTION / tombstone entries logcat recorded for
              // the crashed process.
              val proc = Runtime.getRuntime().exec(
                  arrayOf(
                      "logcat", "-b", "crash", "-d", "-v", "time",
                      "-t", maxLines.toString(),
                      "*:V"
                  )
              )
              promise.resolve(proc.inputStream.bufferedReader().use { it.readText() })
          } catch (e: Exception) {
              promise.reject("LOGCAT_ERROR", e)
          }
      }.start()
  }
}