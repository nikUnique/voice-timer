package com.commitnobug.voice_timer
import android.util.Log
import android.app.Activity
import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Callback
import android.app.KeyguardManager
import android.content.Context
import android.provider.Settings
import android.net.Uri;
import android.app.AlarmManager;
import android.os.DeadObjectException;
import android.view.WindowManager;
import android.view.KeyEvent
import android.media.AudioManager
import android.telecom.TelecomManager;
import android.telephony.TelephonyManager;
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.app.NotificationManager
import android.content.ComponentName
import android.content.pm.PackageManager
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState

private val TAG = "Call"

// Default rewind amount when the caller passes nothing usable.
private const val DEFAULT_REWIND_MS = 15000L

class NativeUtilsModule(private val reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String {
        return "NativeUtilsModule"
    }

    @ReactMethod
    fun getCurrentActivityName(promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity != null && activity is MainActivity) {
            promise.resolve("MainActivity")
        } else {
            promise.resolve("No activity")
        }
    }

    @ReactMethod
    fun checkExactAlarmPermission(promise: Promise) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val alarmManager = reactApplicationContext
                .getSystemService(Context.ALARM_SERVICE) as AlarmManager
            promise.resolve(alarmManager.canScheduleExactAlarms())
        } else {
            promise.resolve(true)
        }
    }

    @ReactMethod
    fun requestExactAlarmPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val alarmManager = reactContext.getSystemService(Context.ALARM_SERVICE) as AlarmManager
            if (!alarmManager.canScheduleExactAlarms()) {
                val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).apply {
                    data = Uri.parse("package:${reactContext.packageName}")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactContext.startActivity(intent)
            }
        }
    }

    @ReactMethod
    fun openNotificationChannel(channelId: String) {
        val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent().apply {
                action = Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS
                putExtra(Settings.EXTRA_APP_PACKAGE, reactApplicationContext.packageName)
                putExtra(Settings.EXTRA_CHANNEL_ID, channelId)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
        } else {
            // API 24–25: no channel settings screen, fall back to app notification settings
            Intent().apply {
                action = Settings.ACTION_APP_NOTIFICATION_SETTINGS
                putExtra("app_package", reactApplicationContext.packageName)
                putExtra("app_uid", reactApplicationContext.applicationInfo.uid)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
        }

        reactApplicationContext.startActivity(intent)
    }

    @ReactMethod
    fun isNotificationChannelHidden(channelId: String, promise: Promise) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            // Notification channels do not exist before Android 8.
            promise.resolve(false)
            return
        }

        val manager =
            reactApplicationContext.getSystemService(NotificationManager::class.java)
        val channel = manager?.getNotificationChannel(channelId)
        promise.resolve(
            channel != null && channel.importance == NotificationManager.IMPORTANCE_NONE,
        )
    }

    @ReactMethod
    fun permitShowingWhenLocked() {
        val activity = reactApplicationContext.currentActivity

        if (activity != null && activity is MainActivity) {
            activity.runOnUiThread {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                    // Android 8.1+
                    activity.setShowWhenLocked(true)
                    activity.setTurnScreenOn(true)
                } else {
                    // Android 7 and below
                    activity.window.addFlags(
                        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                    )
                }
            }
        }
    }

    @ReactMethod
    fun forbidShowingWhenLocked() {
        val activity = reactApplicationContext.currentActivity

        activity?.runOnUiThread {
            if(activity !== null && activity is MainActivity && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                activity.setShowWhenLocked(false)
                activity.setTurnScreenOn(false)
            }
            else if(activity !== null && activity is MainActivity ) {
                activity.window.clearFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                )
            }
        }
 }
        @ReactMethod
        fun closeMainActivity() {
            val activity = reactApplicationContext.currentActivity
            // ✅ clean version
            if (activity != null && activity is MainActivity) {
                activity?.runOnUiThread {
                    activity.moveTaskToBack(true)
                }
            }
        }

    @ReactMethod
    fun moveAppToBackground() {
        val activity = reactApplicationContext.currentActivity

        val keyguardManager = reactApplicationContext?.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager

        val isLocked = keyguardManager.isDeviceLocked
        if(activity !== null && activity is MainActivity && isLocked) {
            activity?.runOnUiThread {
                activity.moveTaskToBack(true)
            }
        }
    }


    @ReactMethod
    fun isDeviceLocked(callback: Callback) {
        val keyguardManager = reactApplicationContext
            .getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager

        callback.invoke(null, keyguardManager.isDeviceLocked)
    }

    @ReactMethod
    fun isPhoneLocked(promise: Promise) {
        val keyguardManager = reactApplicationContext?.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager

        // val isLocked = keyguardManager.isDeviceLocked
        val isLocked = keyguardManager.isKeyguardLocked
        promise.resolve(isLocked)
    }

    @ReactMethod
    fun crashApp() {
        try {
            // Simulate a native crash by throwing a DeadObjectException
            throw DeadObjectException("Simulated DeadObjectException")
        } catch (e: DeadObjectException) {
            // Log the exception (optional)
            e.printStackTrace()
            
            // Force the app to terminate
            System.exit(0)  // This will terminate the app process completely
            // Alternatively, you can use Process.killProcess(Process.myPid()) to kill the process
        }

    }

    @ReactMethod
    fun pressBack() {
        reactApplicationContext.currentActivity?.onBackPressed()
    }

    @ReactMethod
    fun pressHeadsetButton(promise: Promise) {
        try {

            val am = reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            am.dispatchMediaKeyEvent(
                KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_HEADSETHOOK)
            )
            am.dispatchMediaKeyEvent(
                KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_HEADSETHOOK)
            )
            
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", e.message)
        }
    }



    @ReactMethod
    fun answerCall() {
        val tm = reactApplicationContext
            .getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager

        if (tm.callState != TelephonyManager.CALL_STATE_RINGING) {
            return
        }

        val audio = reactApplicationContext
            .getSystemService(Context.AUDIO_SERVICE) as AudioManager

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val telecom = reactApplicationContext
                .getSystemService(Context.TELECOM_SERVICE) as TelecomManager

            try {
                telecom.acceptRingingCall()
            } catch (e: Exception) {
                Log.e("Call", "accept failed", e)
            }
        } else {
            val headsetHook =
                KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_HEADSETHOOK)
            val releaseHook =
                KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_HEADSETHOOK)

            audio.dispatchMediaKeyEvent(headsetHook)
            audio.dispatchMediaKeyEvent(releaseHook)
        }
    }

    private fun sendMediaKey(keyCode: Int) {
        val audioManager = reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val eventTime = SystemClock.uptimeMillis()

        audioManager.dispatchMediaKeyEvent(KeyEvent(eventTime, eventTime, KeyEvent.ACTION_DOWN, keyCode, 0))
        audioManager.dispatchMediaKeyEvent(KeyEvent(eventTime, eventTime, KeyEvent.ACTION_UP, keyCode, 0))
    }

    @ReactMethod
    fun skipNext() {
        sendMediaKey(KeyEvent.KEYCODE_MEDIA_NEXT)
    }


    @ReactMethod
    fun skipPrevious() {
        sendMediaKey(KeyEvent.KEYCODE_MEDIA_PREVIOUS)
    }

    @ReactMethod
    fun rewindKey() {
        sendMediaKey(KeyEvent.KEYCODE_MEDIA_REWIND)
    }

    // Seeks the currently playing media session back by the given
    // number of seconds, independent of how the active player
    // interprets the media rewind key.
    // Resolves false when session access is unavailable (notification
    // access not granted) or no playing seekable session exists, so
    // the caller can fall back to the rewind media key.
    @ReactMethod
    fun rewindSeekBack(seconds: Double, promise: Promise) {
        try {
            val manager = reactApplicationContext
                .getSystemService(MediaSessionManager::class.java)
            if (manager == null) {
                promise.resolve(false)
                return
            }

            val component = ComponentName(
                reactApplicationContext,
                MediaNotificationListener::class.java,
            )
            val sessions = manager.getActiveSessions(component)
            val controller = sessions.firstOrNull { candidate ->
                val state = candidate.playbackState
                state != null &&
                    state.state == PlaybackState.STATE_PLAYING &&
                    state.actions and PlaybackState.ACTION_SEEK_TO != 0L
            }

            if (controller == null) {
                promise.resolve(false)
                return
            }

            val state = controller.playbackState
            if (state == null) {
                promise.resolve(false)
                return
            }

            var position = state.position
            if (state.playbackSpeed > 0) {
                val elapsed = SystemClock.elapsedRealtime() - state.lastPositionUpdateTime
                position += (elapsed * state.playbackSpeed).toLong()
            }

            val rewindMs = (seconds * 1000).toLong().takeIf { it > 0 } ?: DEFAULT_REWIND_MS
            val target = maxOf(0L, position - rewindMs)
            controller.transportControls.seekTo(target)
            promise.resolve(true)
        } catch (e: Exception) {
            Log.w(TAG, "rewindSeekBack unavailable", e)
            promise.resolve(false)
        }
    }

    @ReactMethod
    fun isMediaSessionAccessGranted(promise: Promise) {
        val enabled = Settings.Secure.getString(
            reactApplicationContext.contentResolver,
            "enabled_notification_listeners",
        ) ?: ""
        promise.resolve(enabled.contains(reactApplicationContext.packageName))
    }

    @ReactMethod
    fun openNotificationListenerSettings() {
        val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        reactApplicationContext.startActivity(intent)
    }

    @ReactMethod
    fun setMediaSessionListenerEnabled(enabled: Boolean, promise: Promise) {
        val component = ComponentName(
            reactApplicationContext,
            MediaNotificationListener::class.java,
        )
        try {
            reactApplicationContext.packageManager.setComponentEnabledSetting(
                component,
                if (enabled) PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                else PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                PackageManager.DONT_KILL_APP,
            )
            promise.resolve(true)
        } catch (e: Exception) {
            Log.w(TAG, "setMediaSessionListenerEnabled failed", e)
            promise.resolve(false)
        }
    }
}