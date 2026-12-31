import process from "node:process";
import { isMainThread } from "node:worker_threads";
import { $ as CameraUpdateMode, $t as ResourceUsage, A as initAndroid, At as OpenGlContextProviderFlag, B as bindAddon, Bt as RenderCapabilityFlag, C as ScopedWebGlTextureFrame, Ct as MapLoadError, D as gestureResolveOptions, Dt as NorthOrientation, E as cVersion, Et as NetworkStatus, F as webFree, Ft as Pole, G as CAMERA_AXIS_NOTCH_CAPACITY, Gt as RenderTargetKindFlag, H as AbiVersionMismatchError, Ht as RenderMode, I as webObjectRelease, It as QueueLock, J as CameraChangeMode, Jt as ResourceKindFlag, K as CacheDatabaseOperation, Kt as ResourceErrorReason, Lt as RenderAbandonDisposition, M as setLogCallback, Mt as PaddingKeep, N as setNetworkMode, Nt as PluginTileNecessity, O as getLibraryCapabilities, Ot as OfflineRegionDownloadState, P as webAlloc, Pt as PointerKind, Q as CameraTransitionOutcome, Qt as ResourceStoragePolicy, Rt as RenderBackend, S as ScopedVulkanTextureFrame, St as LogSeverityFlag, T as TileRequestHandle, Tt as NetworkMode, U as MaplibreError, Ut as RenderResult, Vt as RenderDriverKind, W as AcquiredFrameTextureKind, Wt as RenderState, X as CameraChangeSource, Xt as ResourcePriority, Y as CameraChangePartFlag, Yt as ResourceLoadingMethod, Z as CameraNotchSource, Zt as ResourceResponseStatus, _ as ScopedGpuSync, _t as GpuPowerPreference, a as MapHandle, an as StyleImageTextFit, at as FRAME_DEMAND_TOKEN_PACED, b as ScopedOpaqueFdFrame, bt as LogEvent, c as RegistryHandle, cn as StyleTileScheme, ct as GESTURE_RESULT_EVENT_CAPACITY, d as RuntimeHandle, dn as TileOperation, dt as GestureMode, en as RuntimeEventFlag, et as ClipDepthRange, f as RuntimeHandleDiscarding, fn as VULKAN_NON_DISPATCHABLE_HANDLE_NULL, ft as GestureNextTick, g as ScopedDxgiSharedTextureFrame, gn as cameraToOptions, gt as GpuExportKindFlag, h as ScopedDmaBufFrame, hn as Wake, ht as GpuExportKind, i as GpuDeviceHandle, in as StyleExpressionTypeKind, it as DepthStencilFormatFlag, j as setLogAsyncSeverityMask, jt as PROJECTION_NAME_CAPACITY, k as getNetworkState, kt as OpenGlClientApi, l as ResourceRequestHandle, ln as TEXTURE_RING_MAX_DEPTH, lt as GestureAnchor, m as ScopedD3d12TextureFrame, mn as VulkanImageOwner, mt as GlobePanMode, n as AcquiredFrameHandle, nn as RuntimeEventType, nt as D3d12CompositionKind, o as MapHandleDiscarding, on as StyleLayerVisibility, ot as FRAME_DEMAND_TOKEN_STILL_IMAGE, p as ScopedAndroidHardwareBufferFrame, pn as ViewLocationInfoField, pt as GesturePointerFlag, q as CameraAxis, qt as ResourceKind, r as GestureRecognizerHandle, rn as Status, rt as DIAGNOSTIC_MESSAGE_CAPACITY, s as RegistryBuilderHandle, sn as StyleRasterDemEncoding, st as FrameDemandFlag, t as AwaitableWake, tn as RuntimeEventSourceType, tt as ConstrainMode, u as ResourceTransformRequestHandle, un as TerrainSkirtLength, ut as GestureDragAction, v as ScopedIoSurfaceFrame, vt as GpuSyncKind, w as StyleExpressionHandle, wt as MapMode, x as ScopedOpenGlTextureFrame, xt as LogSeverity, y as ScopedMetalTextureFrame, yt as GpuSyncKindFlag, z as installRealm, zt as RenderBackendFlag } from "./wakes-CzpCYstn.mjs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
// src/internal/loader.ts
const SCOPE = "@maplibre/native-ffi";
const RUNTIMES = ["runtime", "runtime-mingw"];
function addonPackage(runtime) {
	let libc = process.platform === "linux" ? "-gnu" : "";
	if (process.platform === "linux" && !("Deno" in globalThis)) libc = process.report.getReport().header.glibcVersionRuntime ? "-gnu" : "-musl";
	return `${SCOPE}-${runtime}-${process.platform}-${process.arch}${libc}`;
}
function isNotFound(error) {
	return error.code === "MODULE_NOT_FOUND";
}
/** The manifest path of each runtime package that is installed. */
function installedRuntimes(require) {
	return RUNTIMES.flatMap((runtime) => {
		try {
			return [[runtime, require.resolve(`${SCOPE}-${runtime}/package.json`)]];
		} catch (error) {
			if (isNotFound(error)) return [];
			throw error;
		}
	});
}
/**
* Loads the addon of the one installed runtime package.
*
* `MAPLIBRE_NATIVE_FFI_ADDON` is for the binding's own suites: it names an
* addon file, relative to the working directory, to load instead.
*/
function loadAddon() {
	const require = createRequire(import.meta.url);
	const path = process.env.MAPLIBRE_NATIVE_FFI_ADDON;
	if (path) return require(resolve(path));
	const installed = installedRuntimes(require);
	if (installed.length === 0) {
		const packages = RUNTIMES.map((runtime) => `${SCOPE}-${runtime}`);
		throw new Error(`no MapLibre Native runtime package is installed; install one of ${packages.join(", ")}`);
	}
	if (installed.length > 1) {
		const packages = installed.map(([runtime]) => `${SCOPE}-${runtime}`);
		throw new Error(`${packages.join(" and ")} are installed; install exactly one runtime package`);
	}
	const [runtime, manifest] = installed[0];
	const addon = `${addonPackage(runtime)}/maplibre_native_ffi.node`;
	try {
		return createRequire(manifest)(addon);
	} catch (error) {
		if (isNotFound(error)) throw new Error(`${SCOPE}-${runtime} has no addon for ${process.platform}-${process.arch}, or its optional dependencies were not installed`, { cause: error });
		throw error;
	}
}
// src/index.ts
/**
* The low-level TypeScript binding for the MapLibre Native C API.
*
* The desktop binding supports Linux with glibc on Node.js, Bun, and Deno,
* Linux with musl on Node.js and Bun, and macOS and Windows on all three runtimes.
* The GNU RISC-V, LoongArch64, and FreeBSD x64 addons support Node.js.
*
* The Windows addons of `@maplibre/native-ffi-runtime` use MSVC. To use a
* MinGW native host on x64, install `@maplibre/native-ffi-runtime-mingw`
* instead.
* Native handles shared with the host must come from the same C library DLL
* that the addon loads.
*
* Every callback reaches the realm's event loop after the native call that
* raised it has returned, so native code answers each synchronous decision
* itself. A provider or transform request arrives as an owner that the host
* answers later.
*
* Native code in the host can supply a wake or a queue lock as a native
* registration: `Wake.native({ callback, userData, releaseUserData })` or
* `QueueLock.native({ lock, unlock, userData, releaseUserData })`, with each
* function pointer and the context as a `bigint` address. Native code calls a
* native wake directly, without a post to the realm. A queue lock has only this
* form, because native code relies on the lock being held when its callback
* returns. The first call that carries a native registration consumes it, and a
* later call throws a `MaplibreError` with the invalid-state status. Native code
* releases the context of a call that it accepts, and the binding calls the
* release for any other call.
*
* A pending binding Promise keeps the process alive, and a callback
* registration or a wake does not. To wait for a callback, call the `wake`
* member of an {@link AwaitableWake} from it and await `next()`.
*
* Every 64-bit C integer, such as a generation, a timestamp, or a 64-bit mask,
* is a `bigint`, so it keeps its full range. `JSON.stringify` throws a
* `TypeError` on a `bigint` unless a replacer converts it.
*
* A JSON value is any value that `JSON.stringify` takes, typed `unknown`, so
* `setStyleLayerProperty("roads", "line-color", "red")` needs no inner quotes.
* In a parameter or a record member, `undefined` is absent, which native code
* reads as empty, and `null` is JSON null, such as the null that restores a
* layer property's default. A value that `JSON.stringify` rejects throws its
* error before the call reaches native code, and one that it skips, such as a
* function, throws a `TypeError`. Returned JSON is the value that `JSON.parse`
* reads, and absent JSON is `undefined`. `JSON.parse` reads every number as a
* `number`, so an integer above 2^53, such as some feature IDs, loses
* precision.
*
* A realm runs on one thread, so it can drive a caller-driven render session:
* make its context current on the JavaScript thread and call
* `serviceDriverWork()` when the driver-work wake arrives. A realm loads one
* copy of the binding.
*
* @packageDocumentation
*/
const scope = globalThis;
const mainRealm = isMainThread && !(scope.WorkerGlobalScope !== void 0 && globalThis instanceof scope.WorkerGlobalScope);
function onExit(listener) {
	process.on("exit", listener);
	if (scope.Deno !== void 0) scope.addEventListener?.("unload", listener);
}
bindAddon(loadAddon(), {
	...mainRealm && { onExit },
	reportError: (error) => queueMicrotask(() => {
		throw error;
	}),
	warnLeak: (message) => process.emitWarning(message, {
		type: "ResourceWarning",
		code: "MAPLIBRE_NATIVE_FFI_LEAK"
	})
}, installRealm);
export { AbiVersionMismatchError, AcquiredFrameHandle, AcquiredFrameTextureKind, AwaitableWake, CAMERA_AXIS_NOTCH_CAPACITY, CacheDatabaseOperation, CameraAxis, CameraChangeMode, CameraChangePartFlag, CameraChangeSource, CameraNotchSource, CameraTransitionOutcome, CameraUpdateMode, ClipDepthRange, ConstrainMode, D3d12CompositionKind, DIAGNOSTIC_MESSAGE_CAPACITY, DepthStencilFormatFlag, FRAME_DEMAND_TOKEN_PACED, FRAME_DEMAND_TOKEN_STILL_IMAGE, FrameDemandFlag, GESTURE_RESULT_EVENT_CAPACITY, GestureAnchor, GestureDragAction, GestureMode, GestureNextTick, GesturePointerFlag, GestureRecognizerHandle, GlobePanMode, GpuDeviceHandle, GpuExportKind, GpuExportKindFlag, GpuPowerPreference, GpuSyncKind, GpuSyncKindFlag, LogEvent, LogSeverity, LogSeverityFlag, MapHandle, MapHandleDiscarding, MapLoadError, MapMode, MaplibreError, NetworkMode, NetworkStatus, NorthOrientation, OfflineRegionDownloadState, OpenGlClientApi, OpenGlContextProviderFlag, PROJECTION_NAME_CAPACITY, PaddingKeep, PluginTileNecessity, PointerKind, Pole, QueueLock, RegistryBuilderHandle, RegistryHandle, RenderAbandonDisposition, RenderBackend, RenderBackendFlag, RenderCapabilityFlag, RenderDriverKind, RenderMode, RenderResult, RenderState, RenderTargetKindFlag, ResourceErrorReason, ResourceKind, ResourceKindFlag, ResourceLoadingMethod, ResourcePriority, ResourceRequestHandle, ResourceResponseStatus, ResourceStoragePolicy, ResourceTransformRequestHandle, ResourceUsage, RuntimeEventFlag, RuntimeEventSourceType, RuntimeEventType, RuntimeHandle, RuntimeHandleDiscarding, ScopedAndroidHardwareBufferFrame, ScopedD3d12TextureFrame, ScopedDmaBufFrame, ScopedDxgiSharedTextureFrame, ScopedGpuSync, ScopedIoSurfaceFrame, ScopedMetalTextureFrame, ScopedOpaqueFdFrame, ScopedOpenGlTextureFrame, ScopedVulkanTextureFrame, ScopedWebGlTextureFrame, Status, StyleExpressionHandle, StyleExpressionTypeKind, StyleImageTextFit, StyleLayerVisibility, StyleRasterDemEncoding, StyleTileScheme, TEXTURE_RING_MAX_DEPTH, TerrainSkirtLength, TileOperation, TileRequestHandle, VULKAN_NON_DISPATCHABLE_HANDLE_NULL, ViewLocationInfoField, VulkanImageOwner, Wake, cVersion, cameraToOptions, gestureResolveOptions, getLibraryCapabilities, getNetworkState, initAndroid, setLogAsyncSeverityMask, setLogCallback, setNetworkMode, webAlloc, webFree, webObjectRelease };
