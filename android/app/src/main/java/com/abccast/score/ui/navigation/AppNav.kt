package com.abccast.score.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.abccast.score.data.importscore.AbcImporter
import com.abccast.score.di.AppContainer
import com.abccast.score.ui.importscore.ImportScreen
import com.abccast.score.ui.importscore.ImportViewModel
import com.abccast.score.ui.library.LibraryScreen
import com.abccast.score.ui.library.LibraryViewModel
import com.abccast.score.ui.player.PlayerScreen
import com.abccast.score.ui.player.PlayerViewModel
import com.abccast.score.ui.settings.SettingsScreen
import com.abccast.score.ui.settings.SettingsViewModel

@Composable
fun AppNav(container: AppContainer) {
    val nav = rememberNavController()
    val context = LocalContext.current
    val libraryVm: LibraryViewModel = viewModel(factory = LibraryViewModel.factory(container.scoreRepository))
    val playerVm: PlayerViewModel = viewModel(
        factory = PlayerViewModel.factory(container.scoreRepository, container.preferences, container.castSessionManager),
    )
    val settingsVm: SettingsViewModel = viewModel(factory = SettingsViewModel.factory(container.preferences))

    NavHost(navController = nav, startDestination = "library") {
        composable("library") {
            LibraryScreen(
                viewModel = libraryVm,
                onOpen = { score -> nav.navigate("player/${score.id}") },
                onImport = { nav.navigate("import") },
                onSettings = { nav.navigate("settings") },
            )
        }
        composable("import") {
            val importVm: ImportViewModel = viewModel(
                factory = ImportViewModel.factory(container.scoreRepository, AbcImporter(context)),
            )
            ImportScreen(
                viewModel = importVm,
                onBack = { nav.popBackStack() },
                onSaved = {
                    nav.popBackStack()
                    nav.navigate("player/$it")
                },
            )
        }
        composable(
            route = "player/{scoreId}",
            arguments = listOf(navArgument("scoreId") { type = NavType.StringType }),
        ) { entry ->
            PlayerScreen(
                scoreId = entry.arguments?.getString("scoreId").orEmpty(),
                viewModel = playerVm,
                onBack = { nav.popBackStack() },
            )
        }
        composable("settings") {
            SettingsScreen(viewModel = settingsVm, onBack = { nav.popBackStack() })
        }
    }
}
