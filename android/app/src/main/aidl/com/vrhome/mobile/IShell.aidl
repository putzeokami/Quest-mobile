package com.vrhome.mobile;
import android.view.Surface;
// Funções que rodam com a permissão do Shizuku (usuário "shell")
interface IShell {
    void destroy() = 16777114;
    int createDisplay(String name, int w, int h, int dpi, in Surface surface) = 1;
    String start(String component, int display) = 2;
    void scroll(int display, float x, float y, float d) = 4;
    void key(int display, int code) = 5;
    boolean text(int display, String t) = 6;
    void release(int display) = 7;
    void touches(int display, long down, int action, in int[] ids, in float[] xy) = 8;
    void surface(int display, in Surface surface) = 9;
}
