// Offline macOS packer. Only process reviewed inputs in an isolated workspace.
// swift tools/preview-pages.swift <PDF or --synthetic or --worksheet> <empty output directory>
import AppKit


let dir = URL(fileURLWithPath: CommandLine.arguments[2])
let input = CommandLine.arguments[1]
let sample = input == "--synthetic" || input == "--worksheet"
let url = sample ? dir.appendingPathComponent("original.pdf") : URL(fileURLWithPath: input)
if sample {
    var box = CGRect(x:0,y:0,width:512,height:724)
    let pdf = CGContext(url as CFURL, mediaBox:&box,nil)!
    let study = ["Garden worksheet 1\n\nDraw a flower.\nAdd a stem and leaves.",
                 "Garden worksheet 2\n\nFind the sun.\nDraw its shape.",
                 "Garden worksheet 3\n\nDraw two leaves.\nColour them green."]
    let notes = ["1   Garden — seeds 🌱\n\nLook at the seeds.\n\nپودا", "2   Garden — leaves\n\nLook at the leaves.\n\nپتے"]
    for text in (input == "--worksheet" ? study : notes) {
        pdf.beginPDFPage(nil)
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(cgContext:pdf, flipped:false)
        (text as NSString).draw(in:CGRect(x:32,y:60,width:460,height:600), withAttributes:[.font:NSFont.systemFont(ofSize:30), .foregroundColor:NSColor.black])
        NSGraphicsContext.restoreGraphicsState()
        pdf.endPDFPage()
    }
    pdf.closePDF()
}
let data = try Data(contentsOf:url)
precondition(data.count <= 2097152)
let doc = CGPDFDocument(CGDataProvider(data:data as CFData)!)!
precondition(!doc.isEncrypted && (1...5).contains(doc.numberOfPages))
for n in 1...doc.numberOfPages {
    let page = doc.page(at:n)!
    let ctx = CGContext(data:nil,width:1024,height:1448,bitsPerComponent:8,bytesPerRow:1024,space:CGColorSpaceCreateDeviceGray(),bitmapInfo:0)!
    let rect = CGRect(x:0,y:0,width:1024,height:1448)
    ctx.setFillColor(gray:1,alpha:1)
    ctx.fill(rect)
    // Fit the visible crop including portrait pages smaller than the output.
    // Explicitly clip so content beyond the crop never enters the margins.
    let crop = page.getBoxRect(.cropBox).intersection(page.getBoxRect(.mediaBox))
    precondition(!crop.isEmpty && !crop.isInfinite)
    let sideways = page.rotationAngle % 180 != 0
    let w = sideways ? crop.height : crop.width
    let h = sideways ? crop.width : crop.height
    let scale = min(rect.width / w, rect.height / h)
    ctx.translateBy(x:(rect.width-w*scale)/2,y:(rect.height-h*scale)/2)
    ctx.scaleBy(x:scale,y:scale)
    let target = CGRect(x:0,y:0,width:w,height:h)
    ctx.clip(to:target)
    ctx.concatenate(page.getDrawingTransform(.cropBox,rect:target,rotate:0,preserveAspectRatio:true))
    ctx.clip(to:crop)
    ctx.drawPDFPage(page)
    try Data(bytes:ctx.data!,count:1024*1448).write(to:dir.appendingPathComponent("\(n).gray"),options:.withoutOverwriting)
}
