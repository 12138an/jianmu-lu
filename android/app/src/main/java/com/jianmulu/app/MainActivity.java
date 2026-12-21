package com.jianmulu.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Window;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/**
 * 建木录 Android 壳。
 * 游戏页面由 GitHub Pages 提供；游戏内的「检查更新」从 version.json 读取新构建指纹并刷新，
 * 以后只有壳本身的变化才需要重新安装 APK，网页内容更新不需要重装。
 */
public class MainActivity extends Activity {
    private static final String GAME_HOST = "12138an.github.io";
    private static final String GAME_URL = "https://12138an.github.io/jianmu-lu/";
    private static final String OFFLINE_URL = "file:///android_asset/offline.html";
    private static final String APP_VERSION = "0.3.0";

    private WebView webView;
    private boolean showingOffline = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Window window = getWindow();
        window.setStatusBarColor(Color.rgb(6, 23, 21));
        window.setNavigationBarColor(Color.rgb(5, 13, 12));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(6, 23, 21));
        webView.setLayoutParams(new FrameLayout.LayoutParams(-1, -1));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setUserAgentString(settings.getUserAgentString() + " JianmuLuApp/" + APP_VERSION);
        WebView.setWebContentsDebuggingEnabled(false);
        webView.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void retry() {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        loadGame();
                    }
                });
            }
        }, "JianmuApp");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                String host = uri.getHost();
                if ("https".equals(scheme) && GAME_HOST.equals(host)) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (ActivityNotFoundException ignored) {
                    // 没有可打开外部链接的应用时留在当前页面。
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showOffline(view);
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse errorResponse) {
                if (request.isForMainFrame() && errorResponse.getStatusCode() >= 400) showOffline(view);
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                if (url != null && url.startsWith("https://")) showingOffline = false;
            }
        });
        webView.setWebChromeClient(new WebChromeClient());
        setContentView(webView);
        loadGame();
    }

    private void showOffline(WebView view) {
        if (showingOffline) return;
        showingOffline = true;
        view.loadUrl(OFFLINE_URL);
    }

    private void loadGame() {
        showingOffline = false;
        // 每次冷启动带独立查询参数：避免 WebView 复用旧 index.html；页面自己的更新检查再处理热更新。
        webView.loadUrl(GAME_URL + "?launch=" + System.currentTimeMillis());
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.stopLoading();
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
