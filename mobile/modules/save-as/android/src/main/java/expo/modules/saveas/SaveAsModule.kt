package expo.modules.saveas

import android.app.Activity
import android.content.Context
import android.content.Intent
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.Serializable

internal data class NewFile(val name: String, val type: String) : Serializable

/** Системное окно «Сохранить как». Отдаёт адрес созданного файла или null. */
internal class CreateDocument : AppContextActivityResultContract<NewFile, String?> {
  override fun createIntent(context: Context, input: NewFile): Intent =
    Intent(Intent.ACTION_CREATE_DOCUMENT)
      .addCategory(Intent.CATEGORY_OPENABLE)
      .setType(input.type)
      .putExtra(Intent.EXTRA_TITLE, input.name)

  override fun parseResult(input: NewFile, resultCode: Int, intent: Intent?): String? =
    intent?.data?.toString().takeIf { resultCode == Activity.RESULT_OK }
}

class SaveAsModule : Module() {
  private lateinit var launcher: AppContextActivityResultLauncher<NewFile, String?>

  override fun definition() = ModuleDefinition {
    Name("SaveAs")

    RegisterActivityContracts {
      launcher = registerForActivityResult(CreateDocument())
    }

    AsyncFunction("pickAsync") Coroutine { name: String, type: String ->
      launcher.launch(NewFile(name, type))
    }
  }
}
