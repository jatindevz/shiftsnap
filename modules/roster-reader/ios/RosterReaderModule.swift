import ExpoModulesCore
import Vision
import PDFKit
import UIKit

public final class RosterReaderModule: Module {
  public func definition() -> ModuleDefinition {
    Name("RosterReader")
    AsyncFunction("read") { (uri: String, pageIndex: Int) -> [String: Any] in
      guard let url = URL(string: uri), url.isFileURL else { throw CocoaError(.fileReadBadFileName) }
      var pages = 1
      let image: UIImage
      if pageIndex >= 0 {
        guard let pdf = PDFDocument(url: url), let page = pdf.page(at: pageIndex) else { throw CocoaError(.fileReadCorruptFile) }
        pages = pdf.pageCount
        let size = page.bounds(for: .mediaBox).size
        let scale = 2700 / max(size.width, size.height)
        image = page.thumbnail(of: CGSize(width:size.width * scale, height:size.height * scale), for:.mediaBox)
      } else {
        guard let file = UIImage(contentsOfFile: url.path) else { throw CocoaError(.fileReadCorruptFile) }
        image = file
      }
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      let normalized = UIGraphicsImageRenderer(size:image.size,format:format).image { _ in image.draw(at:.zero) }
      guard let cg = normalized.cgImage else { throw CocoaError(.fileReadCorruptFile) }
      let request = VNRecognizeTextRequest()
      request.usesLanguageCorrection = false
      try VNImageRequestHandler(cgImage: cg).perform([request])
      var words = [[String: Any]]()
      for result in request.results ?? [] {
        guard let candidate = result.topCandidates(1).first else { continue }
        let text = candidate.string
        for word in text.split(whereSeparator: { $0.isWhitespace }) {
          if let box = try candidate.boundingBox(for: word.startIndex..<word.endIndex)?.boundingBox {
            words.append(["text": String(word), "x": box.midX, "y": 1-box.midY, "w": box.width, "h": box.height])
          }
        }
      }
      return ["pages": pages, "words": words]
    }
  }
}
