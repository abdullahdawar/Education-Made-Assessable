import PDFKit
import AppKit
import CryptoKit
for folder in CommandLine.arguments.dropFirst(){
 let dir=URL(fileURLWithPath:folder)
 let manifest=try JSONSerialization.jsonObject(with:Data(contentsOf:dir.appendingPathComponent("manifest.json"))) as! [String:Any]
 let files=manifest["files"] as! [String:[String:Any]]
 precondition(files.count==9)
 let image=NSImage(size:NSSize(width:1000,height:1136))
 image.lockFocus()
 var index=0
 for name in ["notes"]+(1...7).map({"homework-\($0)"})+["written"] {
  let file=dir.appendingPathComponent(name+(name=="written" ? ".json":".pdf"))
  let bytes=try Data(contentsOf:file)
  let digest=SHA256.hash(data:bytes).map{String(format:"%02x",$0)}.joined()
  precondition(digest==files[name]!["sha256"] as! String)
  if name=="written"{continue}
  let doc=PDFDocument(data:bytes)!
  precondition(doc.pageCount==files[name]!["pages"] as! Int)
  for n in 0..<doc.pageCount {
   let page=doc.page(at:n)!
   let text=page.string!
   precondition(text.unicodeScalars.contains{(0x600...0x6ff).contains($0.value)})
   let thumb=page.thumbnail(of:NSSize(width:200,height:284),for:.mediaBox)
   thumb.draw(in:NSRect(x:index%5*200,y:852-index/5*284,width:200,height:284))
   index+=1
  }
 }
 image.unlockFocus()
 let bitmap=NSBitmapImageRep(data:image.tiffRepresentation!)!
 try bitmap.representation(using:.png,properties:[:])!.write(to:dir.appendingPathComponent("preview.png"))
 print(folder,index)
}
