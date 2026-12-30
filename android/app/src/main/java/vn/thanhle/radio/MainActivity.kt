package vn.thanhle.radio

import android.Manifest
import android.annotation.SuppressLint
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader

/**
 * MainActivity chứa toàn bộ giao diện Đài Radio Thành Lê đã đóng gói sẵn bên trong APK
 * (không cần máy chủ web ngoài). Giữ WebView hoạt động nền khi khóa màn hình nhờ
 * RadioForegroundService.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var isAudioActive = false

    private val stopReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            if (intent?.action == RadioForegroundService.BROADCAST_STOP_FROM_NOTIF) {
                isAudioActive = false
                webView.post {
                    webView.evaluateJavascript("window.__onNativeStopRadio && window.__onNativeStopRadio();", null)
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        requestNotificationPermissionIfNeeded()

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("#160f0a"))
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
                cacheMode = WebSettings.LOAD_DEFAULT
                allowFileAccess = false
                setSupportZoom(false)
            }
            addJavascriptInterface(RadioNativeBridge(), "RadioNative")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest,
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }
            }
        }

        setContentView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/index.html")

        val filter = IntentFilter(RadioForegroundService.BROADCAST_STOP_FROM_NOTIF)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(stopReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            @Suppress("UnspecifiedRegisterReceiverFlag")
            registerReceiver(stopReceiver, filter)
        }

        // Bấm nút Back sẽ ẩn app xuống nền để đài vẫn tiếp tục phát
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    if (isAudioActive) {
                        moveTaskToBack(true)
                    } else {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                    }
                }
            },
        )
    }

    override fun onPause() {
        super.onPause()
        // Không gọi webView.onPause() khi đang phát đài để âm thanh không bị ngắt lúc tắt màn hình
        if (!isAudioActive && !RadioForegroundService.isRunning) {
            webView.onPause()
        }
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
    }

    override fun onDestroy() {
        try {
            unregisterReceiver(stopReceiver)
        } catch (_: Exception) {
        }
        if (isFinishing) {
            RadioForegroundService.stop(this)
            webView.destroy()
        }
        super.onDestroy()
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS,
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                ActivityCompat.requestPermissions(
                    this,
                    arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                    100,
                )
            }
        }
    }

    inner class RadioNativeBridge {
        @JavascriptInterface
        fun updatePlayback(isPlaying: Boolean, title: String, subtitle: String) {
            isAudioActive = isPlaying
            runOnUiThread {
                if (isPlaying) {
                    RadioForegroundService.startOrUpdate(this@MainActivity, title, subtitle)
                } else {
                    RadioForegroundService.stop(this@MainActivity)
                }
            }
        }
    }
}
