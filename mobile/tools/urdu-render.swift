import Foundation
import CoreGraphics
import CryptoKit
import ImageIO
// Fit without cropping or stretching. No scripts, annotations or navigation.
func render(_ page: CGPDFPage) -> Data {
 let w=1024,h=1448
 let ctx=CGContext(data:nil,width:w,height:h,bitsPerComponent:8,bytesPerRow:4*w,space:CGColorSpace(name:CGColorSpace.sRGB)!,bitmapInfo:CGImageAlphaInfo.noneSkipLast.rawValue)!
 let rect=CGRect(x:0,y:0,width:w,height:h)
 ctx.setFillColor(gray:1,alpha:1)
 ctx.fill(rect)
 ctx.concatenate(page.getDrawingTransform(.mediaBox,rect:rect,rotate:0,preserveAspectRatio:true))
 ctx.drawPDFPage(page)
 let bytes=NSMutableData()
 let dst=CGImageDestinationCreateWithData(bytes,"public.png" as CFString,1,nil)!
 CGImageDestinationAddImage(dst,ctx.makeImage()!,nil)
 precondition(CGImageDestinationFinalize(dst))
 return bytes as Data
}
let list=try JSONSerialization.jsonObject(with:Data(contentsOf:URL(fileURLWithPath:CommandLine.arguments[1]))) as! [[String:Any]]
for row in list {
 autoreleasepool {
 let path=row["path"] as! String
 let pdf=CGPDFDocument(URL(fileURLWithPath:path) as CFURL)!
 let expected=row["pages"] as! Int
 precondition(pdf.numberOfPages>0 && (expected==0 || pdf.numberOfPages==expected))
 for n in 1...pdf.numberOfPages {
 autoreleasepool {
 let data=render(pdf.page(at:n)!)
 let hash=SHA256.hash(data:data).map{String(format:"%02x",$0)}.joined()
 if CommandLine.arguments.count==3 {
 let file=URL(fileURLWithPath:CommandLine.arguments[2]).appendingPathComponent(hash+".png")
 if !FileManager.default.fileExists(atPath:file.path){try! data.write(to:file,options:.withoutOverwriting)}
 }
 print(row["sha"]!,n,data.count,hash)
 }
 }
 fflush(stdout)
 }
}
