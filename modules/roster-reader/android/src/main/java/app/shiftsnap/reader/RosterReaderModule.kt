package app.shiftsnap.reader

import android.graphics.Bitmap
import android.graphics.Color
import android.graphics.pdf.PdfRenderer
import android.net.Uri
import android.os.ParcelFileDescriptor
import com.google.android.gms.tasks.Tasks
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.concurrent.TimeUnit

class RosterReaderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("RosterReader")
    AsyncFunction("read") { uri: String, pageIndex: Int ->
      val context = requireNotNull(appContext.reactContext)
      var pageCount = 1
      val image = if (pageIndex < 0) {
        InputImage.fromFilePath(context, Uri.parse(uri))
      } else {
        val file = File(requireNotNull(Uri.parse(uri).path))
        ParcelFileDescriptor.open(file, ParcelFileDescriptor.MODE_READ_ONLY).use { descriptor ->
          PdfRenderer(descriptor).use { pdf ->
            pageCount = pdf.pageCount
            pdf.openPage(pageIndex).use { page ->
              val scale = minOf(3200f / maxOf(page.width, page.height), 4f)
              val bmp = Bitmap.createBitmap((page.width*scale).toInt(), (page.height*scale).toInt(), Bitmap.Config.ARGB_8888)
              bmp.eraseColor(Color.WHITE)
              page.render(bmp, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY)
              InputImage.fromBitmap(bmp, 0)
            }
          }
        }
      }
      val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      try {
        val result = Tasks.await(recognizer.process(image), 45, TimeUnit.SECONDS)
        val entries = result.textBlocks.flatMap { it.lines }.flatMap { it.elements }.mapNotNull { el ->
          el.boundingBox?.let { r ->
            mapOf("text" to el.text, "x" to r.exactCenterX(), "y" to r.exactCenterY(), "h" to r.height(), "w" to r.width())
          }
        }
        mapOf("pages" to pageCount, "words" to entries)
      } finally {
        recognizer.close()
      }
    }
  }
}
