package com.gkdmobility.app;

import android.graphics.Color;
import android.os.Bundle;
import android.os.Looper;
import android.util.Log;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "MainActivity";
    private static volatile boolean exceptionHandlerInstalled = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);

        if (!exceptionHandlerInstalled) {
            exceptionHandlerInstalled = true;
            final Thread.UncaughtExceptionHandler defaultHandler = Thread.getDefaultUncaughtExceptionHandler();
            Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
                @Override
                public void uncaughtException(Thread paramThread, Throwable paramThrowable) {
                    Log.e(TAG, "Uncaught native exception on thread " + (paramThread != null ? paramThread.getName() : "unknown"), paramThrowable);
                    boolean isMainThread = Looper.myLooper() == Looper.getMainLooper();
                    if (!isMainThread && paramThrowable != null && paramThrowable.getMessage() != null) {
                        String msg = paramThrowable.getMessage().toLowerCase();
                        if (msg.contains("alarm")
                            || msg.contains("notification")
                            || msg.contains("fileuriexposed")
                            || msg.contains("firebaseapp")
                            || msg.contains("firebase")
                            || msg.contains("pushnotifications")) {
                            Log.w(TAG, "Prevented app shutdown from non-fatal background native exception: " + msg);
                            return;
                        }
                    }
                    if (defaultHandler != null) {
                        defaultHandler.uncaughtException(paramThread, paramThrowable);
                    }
                }
            });
        }

        super.onCreate(savedInstanceState);

        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().setBackgroundColor(Color.parseColor("#2D2F35"));
            }
        } catch (Exception e) {
            Log.w(TAG, "Unable to set dark WebView background", e);
        }
    }
}
