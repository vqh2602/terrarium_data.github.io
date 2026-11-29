import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

let root = URL(fileURLWithPath: CommandLine.arguments[1])
let files = try FileManager.default.contentsOfDirectory(at: root.appendingPathComponent("iphone-6.9"), includingPropertiesForKeys: nil).filter { $0.pathExtension == "png" }.sorted { $0.lastPathComponent < $1.lastPathComponent }
let width = 1368, height = 1446
let context = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
context.setFillColor(CGColor(red: 0.94, green: 0.93, blue: 0.89, alpha: 1))
context.fill(CGRect(x: 0, y: 0, width: width, height: height))
context.interpolationQuality = .high
for (index, url) in files.enumerated() {
    let image = CGImageSourceCreateImageAtIndex(CGImageSourceCreateWithURL(url as CFURL, nil)!, 0, nil)!
    let x = 12 + (index % 4) * 342
    let top = 12 + (index / 4) * 723
    context.draw(image, in: CGRect(x: CGFloat(x), y: CGFloat(height - top - 691), width: 318, height: 691))
}
let banner = root.appendingPathComponent("banners/terrarium-idle-1920x1080.png")
let image = CGImageSourceCreateImageAtIndex(CGImageSourceCreateWithURL(banner as CFURL, nil)!, 0, nil)!
context.draw(image, in: CGRect(x: 1038, y: 270, width: 318, height: 179))
let destination = CGImageDestinationCreateWithURL(root.appendingPathComponent("contact-sheet.jpg") as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(destination, context.makeImage()!, [kCGImageDestinationLossyCompressionQuality: 0.93] as CFDictionary)
precondition(CGImageDestinationFinalize(destination))
print("Created contact-sheet.jpg")
