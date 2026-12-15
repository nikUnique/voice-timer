package com.commitnobug.voice_timer

import android.service.notification.NotificationListenerService

// Exists only so the app can enumerate other apps' media sessions
// (MediaSessionManager.getActiveSessions requires an enabled
// notification listener component). No notification content is read.
class MediaNotificationListener : NotificationListenerService()
