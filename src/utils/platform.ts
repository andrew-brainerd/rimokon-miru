// True in the iOS (mobile) build, false on the macOS/Windows desktop build. The WKWebView UA on iPhone
// carries "iPhone"; the desktop webviews report "Macintosh"/"Windows". Static for the app's lifetime.
export const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

// The macOS build (an iPad can also report "Macintosh", but it has touch)
export const isMac = !isMobile && /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints === 0;
