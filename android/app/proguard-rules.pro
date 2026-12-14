# ProGuard / R8 rules for ĂnNote (Capacitor + SQLite + Native Plugins)

# Preserve line numbers & source files for Play Console crash symbolication
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Capacitor core & plugins (loaded reflectively via Bridge)
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}

# Capacitor Community SQLite
-keep class com.getcapacitor.community.database.sqlite.** { *; }
-keep class net.sqlcipher.** { *; }
-keep class androidx.sqlite.** { *; }

# Android WebView JavaScript interfaces
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# AndroidX SplashScreen
-keep class androidx.core.splashscreen.** { *; }
