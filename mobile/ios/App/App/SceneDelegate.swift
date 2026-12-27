import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }

        window = UIWindow(windowScene: windowScene)
        window?.rootViewController = CAPBridgeViewController()
        window?.makeKeyAndVisible()
        #if DEBUG && EMA_FOUNDER_USB
        if Bundle.main.bundleIdentifier?.hasPrefix("org.ema.founder.") == true {
            let controller = window?.rootViewController as? CAPBridgeViewController
            controller?.webView?.configuration.userContentController.addScriptMessageHandler(
                CourseInbox(), contentWorld: .page, name: "emaCourseInbox")
        }
        #endif

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}

#if DEBUG && EMA_FOUNDER_USB
import WebKit

// Development-only, read-only inbox. Never expose Documents (contains SQLite).
private final class CourseInbox: NSObject, WKScriptMessageHandlerWithReply {
    #if EMA_FOUNDER_RESET
    private static let launch = UUID().uuidString
    #endif

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        #if EMA_FOUNDER_RESET
        // No storage access. Prove the debug target and a real process restart.
        if message.frameInfo.isMainFrame, origin.protocol == "capacitor",
           origin.host == "localhost", message.body as? String == "founder-reset-target",
           let bundle = Bundle.main.bundleIdentifier {
            replyHandler(["bundle": bundle, "launch": Self.launch], nil)
            return
        }
        #endif
        guard message.frameInfo.isMainFrame, origin.protocol == "capacitor", origin.host == "localhost",
              let args = message.body as? [String: Any], let course = args["course"] as? String,
              course.range(of: #"^(g[1-6]-(english|mathematics|science|urdu|pakistan-studies)|g[4-6]-computer-science)\z"#,
                           options: .regularExpression) != nil,
              let root = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first else {
            replyHandler(nil, "Invalid course request")
            return
        }
        let folder = root.appendingPathComponent("EMAIncoming")
        let dir = open(folder.path, O_DIRECTORY | O_RDONLY | O_NOFOLLOW)
        guard dir >= 0 else { replyHandler(nil, "Missing inbox"); return }
        defer { close(dir) }
        let fd = openat(dir, course + ".ema", O_RDONLY | O_NONBLOCK | O_NOFOLLOW)
        if fd < 0 && errno == ENOENT && args.count == 1 { replyHandler(0, nil); return }
        guard fd >= 0 else { replyHandler(nil, "Missing course"); return }
        let file = FileHandle(fileDescriptor: fd, closeOnDealloc: true)
        defer { try? file.close() }
        var info = stat()
        guard fstat(fd, &info) == 0, info.st_mode & S_IFMT == S_IFREG,
              info.st_nlink == 1, info.st_size > 0, info.st_size <= 66 * 1024 * 1024 else {
            replyHandler(nil, "Invalid course file")
            return
        }
        if args.count == 1 { replyHandler(info.st_size, nil); return }
        guard let offset = args["offset"] as? Int, let count = args["count"] as? Int,
              offset >= 0, offset <= info.st_size, count > 0, count <= 1048576,
              count <= Int(info.st_size) - offset else { replyHandler(nil, "Invalid range"); return }
        do {
            try file.seek(toOffset: UInt64(offset))
            guard let data = try file.read(upToCount: count), data.count == count else {
                replyHandler(nil, "Incomplete range")
                return
            }
            replyHandler(data.base64EncodedString(), nil)
        } catch { replyHandler(nil, "Course read failed") }
    }
}
#endif
