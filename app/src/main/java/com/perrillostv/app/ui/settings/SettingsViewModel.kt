package com.perrillostv.app.ui.settings

import androidx.appcompat.app.AppCompatDelegate
import androidx.core.os.LocaleListCompat
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.perrillostv.app.data.local.PreferencesManager
import com.perrillostv.app.data.model.Profile
import com.perrillostv.app.data.model.Session
import com.perrillostv.app.data.repository.XtreamRepository
import com.perrillostv.app.ui.update.UpdateInfo
import com.perrillostv.app.ui.update.UpdateManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.io.File

sealed interface UpdateUiState {
    data object Idle : UpdateUiState
    data object Checking : UpdateUiState
    data object Latest : UpdateUiState
    data class Available(val info: UpdateInfo) : UpdateUiState
    data class Downloading(val progress: Int) : UpdateUiState
    data class Ready(val file: File, val info: UpdateInfo) : UpdateUiState
    data object Error : UpdateUiState
}

data class SettingsUiState(
    val dark: Boolean = true,
    val language: String = "es",
    val hasPin: Boolean = false,
    val profiles: List<Profile> = emptyList(),
    val update: UpdateUiState = UpdateUiState.Idle
)

class SettingsViewModel(
    private val session: Session,
    private val profile: Profile,
    private val preferences: PreferencesManager,
    private val xtream: XtreamRepository,
    private val updateManager: UpdateManager
) : ViewModel() {

    private val _state = MutableStateFlow(SettingsUiState())
    val state = _state.asStateFlow()

    init {
        combine(
            preferences.darkThemeFlow,
            preferences.languageFlow,
            preferences.pinHashFlow,
            preferences.profilesFlow
        ) { dark, language, pinHash, profiles ->
            _state.update {
                it.copy(
                    dark = dark,
                    language = language,
                    hasPin = pinHash != null,
                    profiles = profiles
                )
            }
        }.launchIn(viewModelScope)
    }

    fun setDarkTheme(dark: Boolean) {
        viewModelScope.launch { preferences.setDarkTheme(dark) }
    }

    fun setLanguage(tag: String) {
        viewModelScope.launch { preferences.setLanguage(tag) }
        AppCompatDelegate.setApplicationLocales(LocaleListCompat.forLanguageTags(tag))
    }

    fun verifyPin(pin: String, onResult: (Boolean) -> Unit) {
        viewModelScope.launch { onResult(preferences.verifyPin(pin)) }
    }

    fun savePin(pin: String) {
        viewModelScope.launch { preferences.setPin(pin) }
    }

    fun removePin() {
        viewModelScope.launch { preferences.setPin(null) }
    }

    fun saveProfile(updated: Profile) {
        viewModelScope.launch { preferences.upsertProfile(updated) }
    }

    fun deleteProfile(target: Profile) {
        viewModelScope.launch { preferences.deleteProfile(target.id) }
    }

    fun switchProfile() {
        viewModelScope.launch { preferences.setActiveProfile(null) }
    }

    fun logout() {
        viewModelScope.launch {
            preferences.clearSession()
            xtream.clearCache()
        }
    }

    fun checkUpdates() {
        val current = _state.value.update
        if (current is UpdateUiState.Checking || current is UpdateUiState.Downloading) return
        viewModelScope.launch {
            _state.update { it.copy(update = UpdateUiState.Checking) }
            val info = updateManager.check()
            _state.update {
                it.copy(update = if (info == null) UpdateUiState.Latest else UpdateUiState.Available(info))
            }
        }
    }

    fun downloadUpdate(info: UpdateInfo) {
        viewModelScope.launch {
            _state.update { it.copy(update = UpdateUiState.Downloading(0)) }
            val file = updateManager.download(info) { progress ->
                _state.update { it.copy(update = UpdateUiState.Downloading(progress)) }
            }
            _state.update {
                it.copy(
                    update = if (file != null) UpdateUiState.Ready(file, info) else UpdateUiState.Error
                )
            }
        }
    }

    fun installUpdate(file: File) {
        updateManager.install(file)
    }

    fun resetUpdate() {
        _state.update { it.copy(update = UpdateUiState.Idle) }
    }
}
