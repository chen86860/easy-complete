use std::boxed::Box;
use std::ffi::c_void;
use std::pin::Pin;

use accessibility::util::ax_call;
use accessibility_sys::{
    AXError, AXObserverAddNotification, AXObserverCallback, AXObserverCreate, AXObserverGetRunLoopSource,
    AXObserverRef, AXUIElement, kAXErrorSuccess, pid_t,
};
use core_foundation::base::{CFRelease, CFRetain, TCFType};
use core_foundation::runloop::{
    CFRunLoopAddSource, CFRunLoopGetCurrent, CFRunLoopRef, CFRunLoopRemoveSource, kCFRunLoopDefaultMode,
};
use core_foundation::string::{CFString, CFStringRef};

pub struct AXObserver<T> {
    inner: AXObserverRef,
    run_loop: CFRunLoopRef,
    ax_ref: AXUIElement,
    callback_data: Pin<Box<T>>,
}

// SAFETY: Pointers AXObserverRef, CFRunLoopRef, AXUIElementRef are thread-safe CF references.
unsafe impl<T> Send for AXObserver<T> {}
unsafe impl<T> Sync for AXObserver<T> {}

impl<T> AXObserver<T> {
    pub unsafe fn create(
        pid: pid_t,
        ax_ref: AXUIElement,
        data: T,
        callback: AXObserverCallback,
    ) -> Result<Self, AXError> {
        let observer = ax_call(|x: *mut AXObserverRef| AXObserverCreate(pid, callback, x))?;

        let run_loop = CFRunLoopGetCurrent();
        CFRetain(run_loop.cast());
        CFRunLoopAddSource(run_loop, AXObserverGetRunLoopSource(observer), kCFRunLoopDefaultMode);

        Ok(Self {
            inner: observer,
            run_loop,
            ax_ref,
            callback_data: Box::pin(data),
        })
    }

    pub unsafe fn subscribe(&mut self, ax_event: &str) -> Result<(), AXError> {
        // Deliberately not `ax_call`: that helper is for APIs that report their result
        // through an out-parameter, so it ends with `MaybeUninit::<V>::assume_init()`.
        // `AXObserverAddNotification` writes no such value, and asserting an initialised
        // `c_void` is undefined behaviour that optimised builds fold into an
        // unconditional `Err`, leaving every subscription looking rejected.
        let callback_data: *const T = &*self.callback_data;
        let err = AXObserverAddNotification(
            self.inner,
            self.ax_ref.as_concrete_TypeRef(),
            CFString::from(ax_event).as_CFTypeRef() as CFStringRef,
            callback_data as *const _ as *mut c_void,
        );

        if err == kAXErrorSuccess { Ok(()) } else { Err(err) }
    }
}

impl<T> Drop for AXObserver<T> {
    fn drop(&mut self) {
        unsafe {
            CFRunLoopRemoveSource(
                self.run_loop,
                AXObserverGetRunLoopSource(self.inner),
                kCFRunLoopDefaultMode,
            );
            CFRelease(self.run_loop.cast());
            CFRelease(self.inner.cast());
        }
    }
}
