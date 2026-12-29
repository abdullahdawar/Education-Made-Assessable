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

        #if DEBUG && EMA_FOUNDER_PDF
        if Bundle.main.bundleIdentifier?.hasPrefix("org.ema.founder.") == true {
            let controller = window?.rootViewController as? CAPBridgeViewController
            controller?.webView?.configuration.userContentController.addScriptMessageHandler(
                OriginalPage(), contentWorld: .page, name: "emaOriginalPage")
            #if EMA_WRITTEN_PDF_V1
            controller?.webView?.configuration.userContentController.addScriptMessageHandler(
                OriginalPage(), contentWorld: .page, name: "emaWrittenOriginalV1")
            #endif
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

#if DEBUG && EMA_FOUNDER_PDF
import WebKit
import CryptoKit

// Only independently pinned originals. No navigation, file paths,
// document actions, external viewers, temporary files or export capability.
private final class OriginalPage: NSObject, WKScriptMessageHandlerWithReply {
    private static func digest(_ bytes: Data) -> String {
        SHA256.hash(data: bytes).map { String(format: "%02x", $0) }.joined()
    }

    private static let approved: Set<String> = {
        guard let url = Bundle.main.url(forResource: "pdf-pins", withExtension: nil),
              let bytes = try? Data(contentsOf: url), bytes.count == 23919,
              digest(bytes) == "fbd595c544042851653e8dfafc16ebc7363318072a7bea944aa56884258b2880",
              let text = String(data: bytes, encoding: .ascii) else { return [] }
        return Set(text.components(separatedBy: "\n"))
    }()

    #if EMA_WRITTEN_PDF_V1
    private static let written: Set<String> = {
        guard let url = Bundle.main.url(forResource: "written-pins", withExtension: nil),
              let bytes = try? Data(contentsOf: url), bytes.count == 92194,
              digest(bytes) == "9c8b3081bcef23b445f2fcc654678e5fa2cef0224a6d4adcf6f869f7aec192a1",
              let text = String(data: bytes, encoding: .ascii) else { return [] }
        return Set(text.components(separatedBy: "\n"))
    }()
    #endif

    private static func admitted(_ name: String, data: Data, count: Int) -> Bool {
        #if EMA_WRITTEN_PDF_V1
        if name == "emaWrittenOriginalV1" {
            return (1...8).contains(count) && data.count <= 98817 &&
                written.contains("\(digest(data)) \(data.count) \(count)")
        }
        #endif
        return name == "emaOriginalPage" && (1...5).contains(count) &&
            data.count <= 98304 && approved.contains(digest(data))
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.protocol == "capacitor", origin.host == "localhost",
              let args = message.body as? [String: Any], args.count == 3,
              let encoded = args["bytes"] as? String, encoded.utf8.count <= 131756,
              let bytes = Data(base64Encoded: encoded),
              let index = args["page"] as? Int, let count = args["count"] as? Int,
              Self.admitted(message.name, data: bytes, count: count), (1...count).contains(index),
              let provider = CGDataProvider(data: bytes as CFData),
              let document = CGPDFDocument(provider), !document.isEncrypted,
              document.numberOfPages == count, let page = document.page(at: index) else {
            replyHandler(nil, "Original unavailable")
            return
        }
        let rect = CGRect(x: 0, y: 0, width: 1024, height: 1448)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        let png = UIGraphicsImageRenderer(bounds: rect, format: format).pngData { renderer in
            let ctx = renderer.cgContext
            ctx.setFillColor(UIColor.white.cgColor)
            ctx.fill(rect)
            ctx.translateBy(x: 0, y: rect.height)
            ctx.scaleBy(x: 1, y: -1)
            ctx.concatenate(page.getDrawingTransform(.cropBox, rect: rect, rotate: 0, preserveAspectRatio: true))
            ctx.drawPDFPage(page)
        }
        guard png.count <= 2097152 else { replyHandler(nil, "Page too large"); return }
        replyHandler(png.base64EncodedString(), nil)
    }
}
#endif
