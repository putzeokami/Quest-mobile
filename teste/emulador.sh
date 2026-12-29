set -x
PS4='+ $(date +%T) '
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
export PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH
export ANDROID_AVD_HOME=$HOME/avds; mkdir -p $ANDROID_AVD_HOME
IMG="system-images;android-34;google_apis;x86_64"
yes | timeout 300 sdkmanager --install emulator platform-tools "$IMG" > /dev/null
echo no | avdmanager create avd -n t -k "$IMG" --force -d pixel_6
C=$(find $ANDROID_AVD_HOME -path '*t.avd/config.ini' | head -1); printf 'hw.lcd.width=720\nhw.lcd.height=1600\nhw.lcd.density=280\nhw.ramSize=6144\nhw.cpu.ncore=4\n' >> "$C"
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu ${GPU:-swiftshader_indirect} -memory 6144 -cores 4 > /tmp/emu.txt 2>&1 &
sleep 20; cp /tmp/emu.txt out/emulador.txt; ls -la /dev/kvm; free -g | head -2; df -h / | tail -1; cat "$C"
timeout 200 adb wait-for-device || { cp /tmp/emu.txt out/emulador.txt; exit 1; }; timeout 300 bash -c 'until [ "$(adb shell getprop sys.boot_completed | tr -d "\r")" = 1 ]; do sleep 3; done'
adb shell settings put secure immersive_mode_confirmations confirmed
adb shell settings put global window_animation_scale 0; adb shell input keyevent 82
timeout 120 adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell dumpsys package com.google.android.webview | grep versionName | head -1
# 1) serviço do Shizuku, rodado direto pelo adb (mesma permissão)
P=$(adb shell pm path com.vrhome.mobile | sed 's/package://' | tr -d '\r')
timeout 60 adb shell "CLASSPATH=$P app_process / com.vrhome.mobile.ShellService com.android.settings/.Settings /data/local/tmp/s 400 400"
for i in 0 1 2; do adb pull /data/local/tmp/s$i.png out/shell$i.png; done
# 2) Shizuku de verdade
URL=$(curl -s https://api.github.com/repos/RikkaApps/Shizuku/releases/latest | grep browser_download_url | grep apk | head -1 | cut -d'"' -f4); curl -sL -o /tmp/s.apk "$URL"; timeout 90 adb install /tmp/s.apk
SP=$(adb shell pm path moe.shizuku.privileged.api | sed 's/package://;s/base.apk//' | tr -d '\r'); adb shell monkey -p moe.shizuku.privileged.api 1; sleep 6
timeout 25 adb shell "${SP}lib/x86_64/libshizuku.so" < /dev/null; sleep 3; adb shell input keyevent 3
adb logcat -c
sleep 45
timeout 25 adb shell "${SP}lib/x86_64/libshizuku.so" < /dev/null; sleep 3
for k in 1 2 3; do adb shell am start -n com.vrhome.mobile/.MainActivity; sleep 25; PID=$(adb shell pidof com.vrhome.mobile | tr -d '\r'); [ -n "$PID" ] && break; done
adb forward tcp:9222 localabstract:webview_devtools_remote_$PID
EMU=$(pgrep -f 'qemu-system' | head -1); timeout 600 node teste/roteiro.mjs & N=$!; while kill -0 $N 2>/dev/null; do kill -0 $EMU 2>/dev/null || { echo EMULADOR CAIU; kill $N; touch /tmp/caiu; }; sleep 2; done
timeout 30 adb logcat -d | grep -iE "QuestMobile|AndroidRuntime|FATAL|chromium.*(ERROR|console)|vrhome|MediaCodec.*rror" | tail -120 > out/logcat.txt
timeout 30 adb logcat -d | grep -iE "gl_|gles|gpu|context|lowmemory|lmkd|SharedImage|Skia" | tail -150 > out/gpu.txt
