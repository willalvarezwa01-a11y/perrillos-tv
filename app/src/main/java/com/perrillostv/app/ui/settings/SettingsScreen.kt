package com.perrillostv.app.ui.settings

import android.widget.Toast
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountCircle
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material.icons.rounded.InstallMobile
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material.icons.rounded.Logout
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.SwitchAccount
import androidx.compose.material.icons.rounded.Update
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.perrillostv.app.BuildConfig
import com.perrillostv.app.R
import com.perrillostv.app.core.ServiceLocator
import com.perrillostv.app.data.local.PreferencesManager
import com.perrillostv.app.data.model.Profile
import com.perrillostv.app.data.model.Session
import com.perrillostv.app.ui.components.BrandButton
import com.perrillostv.app.ui.components.ConfirmDialog
import com.perrillostv.app.ui.components.FocusChip
import com.perrillostv.app.ui.components.FocusableCard
import com.perrillostv.app.ui.components.PinEntryDialog
import com.perrillostv.app.ui.components.PinSetupDialog
import com.perrillostv.app.ui.components.ProfileAvatar
import com.perrillostv.app.ui.components.SettingsRow
import com.perrillostv.app.ui.components.SettingsSection
import com.perrillostv.app.ui.theme.Amber
import com.perrillostv.app.ui.theme.AvatarPalette
import com.perrillostv.app.ui.theme.Coral
import com.perrillostv.app.ui.update.UpdateInfo
import java.io.File

private enum class PinFlow { None, VerifyChange, SetupChange, VerifyRemove }

@Composable
fun SettingsScreen(session: Session, profile: Profile) {
    val viewModel: SettingsViewModel = viewModel(
        key = "settings_${profile.id}",
        factory = viewModelFactory {
            initializer {
                SettingsViewModel(
                    session = session,
                    profile = profile,
                    preferences = ServiceLocator.preferences,
                    xtream = ServiceLocator.xtream,
                    updateManager = ServiceLocator.updateManager
                )
            }
        }
    )
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current

    var pinFlow by remember { mutableStateOf(PinFlow.None) }
    var pinError by remember { mutableStateOf(false) }
    var showEditor by remember { mutableStateOf(false) }
    var editorTarget by remember { mutableStateOf<Profile?>(null) }
    var deleteTarget by remember { mutableStateOf<Profile?>(null) }
    var confirmLogout by remember { mutableStateOf(false) }

    Box(
        Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
        contentAlignment = Alignment.TopCenter
    ) {
        Column(
            Modifier
                .widthIn(max = 880.dp)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 26.dp)
        ) {
            Text(
                text = stringResource(R.string.settings_title),
                style = MaterialTheme.typography.displaySmall,
                fontWeight = FontWeight.Black,
                color = MaterialTheme.colorScheme.onBackground
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = profile.name,
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )

            SettingsSection(title = stringResource(R.string.settings_account)) {
                SettingsRow(
                    icon = Icons.Rounded.AccountCircle,
                    title = session.displayName,
                    subtitle = "${session.serverUrl}\n${session.username}",
                    onClick = { confirmLogout = true }
                ) {
                    Text(
                        text = stringResource(R.string.action_change),
                        color = Coral,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            SettingsSection(title = stringResource(R.string.settings_appearance)) {
                SettingsRow(
                    icon = Icons.Rounded.DarkMode,
                    title = stringResource(R.string.settings_theme),
                    subtitle = stringResource(
                        if (state.dark) R.string.settings_theme_dark else R.string.settings_theme_light
                    ),
                    onClick = { viewModel.setDarkTheme(!state.dark) }
                ) {
                    Switch(
                        checked = state.dark,
                        onCheckedChange = { viewModel.setDarkTheme(it) }
                    )
                }
                Spacer(Modifier.height(10.dp))
                Text(
                    text = stringResource(R.string.settings_language),
                    style = MaterialTheme.typography.labelLarge,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(start = 4.dp, bottom = 8.dp)
                )
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    LanguageChip("es", R.string.language_es, state.language) { viewModel.setLanguage(it) }
                    LanguageChip("en", R.string.language_en, state.language) { viewModel.setLanguage(it) }
                    LanguageChip("pt", R.string.language_pt, state.language) { viewModel.setLanguage(it) }
                }
            }

            SettingsSection(title = stringResource(R.string.settings_parental)) {
                SettingsRow(
                    icon = Icons.Rounded.Lock,
                    title = stringResource(R.string.pin_title),
                    subtitle = stringResource(
                        if (state.hasPin) R.string.settings_pin_active else R.string.settings_pin_inactive
                    ) + " · " + stringResource(R.string.settings_pin_desc),
                    onClick = {
                        pinError = false
                        pinFlow = if (state.hasPin) PinFlow.VerifyChange else PinFlow.SetupChange
                    }
                ) {
                    Text(
                        text = stringResource(
                            if (state.hasPin) R.string.settings_pin_change else R.string.settings_pin_configure
                        ),
                        color = Coral,
                        fontWeight = FontWeight.Bold
                    )
                }
                if (state.hasPin) {
                    Spacer(Modifier.height(10.dp))
                    SettingsRow(
                        icon = Icons.Rounded.LockOpen,
                        title = stringResource(R.string.settings_pin_remove),
                        onClick = {
                            pinError = false
                            pinFlow = PinFlow.VerifyRemove
                        }
                    )
                }
            }

            SettingsSection(title = stringResource(R.string.settings_profiles)) {
                state.profiles.forEach { item ->
                    SettingsRow(
                        icon = Icons.Rounded.Person,
                        title = item.name,
                        subtitle = if (item.kids) stringResource(R.string.settings_profile_kids_note) else null,
                        onClick = {
                            editorTarget = item
                            showEditor = true
                        }
                    ) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            if (item.kids) {
                                Icon(
                                    Icons.Rounded.Star,
                                    contentDescription = null,
                                    tint = Amber,
                                    modifier = Modifier.size(18.dp)
                                )
                            }
                            if (item.id == profile.id) {
                                Icon(
                                    Icons.Rounded.Check,
                                    contentDescription = null,
                                    tint = Coral,
                                    modifier = Modifier.size(20.dp)
                                )
                            }
                            if (item.id != profile.id) {
                                MiniIconButton(
                                    icon = Icons.Rounded.Delete,
                                    contentDescription = stringResource(R.string.action_delete),
                                    onClick = { deleteTarget = item }
                                )
                            }
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                }
                if (state.profiles.size < PreferencesManager.MAX_PROFILES) {
                    SettingsRow(
                        icon = Icons.Rounded.Add,
                        title = stringResource(R.string.profile_add),
                        onClick = {
                            editorTarget = null
                            showEditor = true
                        }
                    )
                    Spacer(Modifier.height(6.dp))
                }
                SettingsRow(
                    icon = Icons.Rounded.SwitchAccount,
                    title = stringResource(R.string.settings_change_profile),
                    onClick = { viewModel.switchProfile() }
                )
            }

            SettingsSection(title = stringResource(R.string.settings_update)) {
                SettingsRow(
                    icon = Icons.Rounded.Update,
                    title = stringResource(R.string.settings_update),
                    subtitle = stringResource(R.string.settings_update_current, BuildConfig.VERSION_NAME),
                    onClick = { viewModel.checkUpdates() }
                ) {
                    Text(
                        text = stringResource(R.string.settings_update_check),
                        color = Coral,
                        fontWeight = FontWeight.Bold
                    )
                }
                Spacer(Modifier.height(10.dp))
                UpdateStatus(
                    update = state.update,
                    onCheck = { viewModel.checkUpdates() },
                    onDownload = { viewModel.downloadUpdate(it) },
                    onInstall = { viewModel.installUpdate(it) }
                )
            }

            SettingsSection(title = stringResource(R.string.settings_about)) {
                Image(
                    painter = painterResource(R.drawable.tv_banner),
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(150.dp)
                        .clip(RoundedCornerShape(18.dp))
                )
                Spacer(Modifier.height(14.dp))
                SettingsRow(
                    icon = Icons.Rounded.Logout,
                    title = stringResource(R.string.settings_logout),
                    onClick = { confirmLogout = true }
                )
                Spacer(Modifier.height(16.dp))
                Text(
                    text = stringResource(R.string.settings_version, BuildConfig.VERSION_NAME),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(start = 4.dp)
                )
                Text(
                    text = stringResource(R.string.brand_tagline),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(start = 4.dp, top = 2.dp)
                )
            }

            Spacer(Modifier.height(10.dp))
            Text(
                text = stringResource(R.string.powered_by),
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
                modifier = Modifier.align(Alignment.CenterHorizontally)
            )
            Spacer(Modifier.height(20.dp))
        }
    }

    if (pinFlow == PinFlow.VerifyChange || pinFlow == PinFlow.VerifyRemove) {
        val removing = pinFlow == PinFlow.VerifyRemove
        PinEntryDialog(
            title = stringResource(if (removing) R.string.settings_pin_remove else R.string.settings_pin_change),
            subtitle = stringResource(R.string.settings_pin_required_desc),
            error = if (pinError) stringResource(R.string.settings_pin_wrong) else null,
            onDismiss = {
                pinFlow = PinFlow.None
                pinError = false
            },
            onConfirm = { entered ->
                viewModel.verifyPin(entered) { valid ->
                    if (valid) {
                        pinError = false
                        if (removing) {
                            viewModel.removePin()
                            pinFlow = PinFlow.None
                            Toast.makeText(context, R.string.settings_pin_remove, Toast.LENGTH_SHORT).show()
                        } else {
                            pinFlow = PinFlow.SetupChange
                        }
                    } else {
                        pinError = true
                    }
                }
            }
        )
    }

    if (pinFlow == PinFlow.SetupChange) {
        PinSetupDialog(
            onDismiss = { pinFlow = PinFlow.None },
            onSave = { pin ->
                viewModel.savePin(pin)
                pinFlow = PinFlow.None
                Toast.makeText(context, R.string.settings_pin_saved, Toast.LENGTH_SHORT).show()
            }
        )
    }

    if (showEditor) {
        ProfileEditorDialog(
            initial = editorTarget,
            onDismiss = {
                showEditor = false
                editorTarget = null
            },
            onSave = { updated ->
                viewModel.saveProfile(updated)
                showEditor = false
                editorTarget = null
            }
        )
    }

    deleteTarget?.let { target ->
        ConfirmDialog(
            title = stringResource(R.string.action_delete),
            message = stringResource(R.string.profile_delete_confirm),
            confirmLabel = stringResource(R.string.action_delete),
            onDismiss = { deleteTarget = null },
            onConfirm = {
                viewModel.deleteProfile(target)
                deleteTarget = null
            }
        )
    }

    if (confirmLogout) {
        ConfirmDialog(
            title = stringResource(R.string.settings_logout),
            message = stringResource(R.string.settings_logout_confirm),
            confirmLabel = stringResource(R.string.settings_logout),
            onDismiss = { confirmLogout = false },
            onConfirm = {
                confirmLogout = false
                viewModel.logout()
            }
        )
    }
}

@Composable
private fun LanguageChip(
    tag: String,
    labelRes: Int,
    current: String,
    onSelect: (String) -> Unit
) {
    FocusChip(
        label = stringResource(labelRes),
        selected = current == tag,
        onClick = { onSelect(tag) }
    )
}

@Composable
private fun UpdateStatus(
    update: UpdateUiState,
    onCheck: () -> Unit,
    onDownload: (UpdateInfo) -> Unit,
    onInstall: (File) -> Unit
) {
    when (update) {
        UpdateUiState.Idle -> Text(
            text = stringResource(R.string.settings_ota_note),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(start = 4.dp)
        )
        UpdateUiState.Checking -> Row(
            Modifier.padding(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            CircularProgressIndicator(
                color = Coral,
                strokeWidth = 2.dp,
                modifier = Modifier.size(18.dp)
            )
            Spacer(Modifier.width(10.dp))
            Text(
                text = stringResource(R.string.settings_update_checking),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        UpdateUiState.Latest -> Text(
            text = stringResource(R.string.settings_update_latest),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(start = 4.dp)
        )
        is UpdateUiState.Available -> Surface(
            color = MaterialTheme.colorScheme.surfaceVariant,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(Modifier.padding(16.dp)) {
                Text(
                    text = stringResource(
                        R.string.settings_update_available,
                        update.info.versionName
                    ),
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface
                )
                update.info.changelog?.takeIf { it.isNotBlank() }?.let { changelog ->
                    Spacer(Modifier.height(8.dp))
                    Text(
                        text = stringResource(R.string.update_changelog),
                        style = MaterialTheme.typography.labelLarge,
                        color = Coral
                    )
                    Text(
                        text = changelog,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
                Spacer(Modifier.height(14.dp))
                BrandButton(
                    text = stringResource(R.string.settings_update_download),
                    icon = Icons.Rounded.Download,
                    onClick = { onDownload(update.info) }
                )
            }
        }
        is UpdateUiState.Downloading -> Surface(
            color = MaterialTheme.colorScheme.surfaceVariant,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(Modifier.padding(16.dp)) {
                Text(
                    text = stringResource(R.string.settings_update_downloading, update.progress),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(Modifier.height(10.dp))
                LinearProgressIndicator(
                    progress = { (update.progress / 100f).coerceIn(0f, 1f) },
                    color = Coral,
                    trackColor = MaterialTheme.colorScheme.surface,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(6.dp)
                        .clip(RoundedCornerShape(3.dp))
                )
            }
        }
        is UpdateUiState.Ready -> Surface(
            color = MaterialTheme.colorScheme.surfaceVariant,
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(Modifier.padding(16.dp)) {
                Text(
                    text = stringResource(R.string.settings_update_ready),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface
                )
                Spacer(Modifier.height(12.dp))
                BrandButton(
                    text = stringResource(R.string.settings_update_install),
                    icon = Icons.Rounded.InstallMobile,
                    onClick = { onInstall(update.file) }
                )
                Spacer(Modifier.height(8.dp))
                Text(
                    text = stringResource(R.string.settings_apk_permission),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }
        UpdateUiState.Error -> Column(Modifier.padding(start = 4.dp)) {
            Text(
                text = stringResource(R.string.settings_update_error),
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.error
            )
            Spacer(Modifier.height(10.dp))
            BrandButton(
                text = stringResource(R.string.action_retry),
                onClick = onCheck
            )
        }
    }
}

@Composable
private fun MiniIconButton(
    icon: ImageVector,
    contentDescription: String,
    onClick: () -> Unit
) {
    FocusableCard(
        onClick = onClick,
        modifier = Modifier.size(34.dp),
        shape = CircleShape,
        focusedScale = 1.16f
    ) {
        Box(
            Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.surface),
            contentAlignment = Alignment.Center
        ) {
            Icon(
                icon,
                contentDescription = contentDescription,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(17.dp)
            )
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun ProfileEditorDialog(
    initial: Profile?,
    onDismiss: () -> Unit,
    onSave: (Profile) -> Unit
) {
    var name by remember(initial) { mutableStateOf(initial?.name.orEmpty()) }
    var avatarIndex by remember(initial) { mutableIntStateOf(initial?.avatarIndex ?: 0) }
    var kids by remember(initial) { mutableStateOf(initial?.kids ?: false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(
                text = stringResource(
                    if (initial == null) R.string.profile_new else R.string.profile_edit
                )
            )
        },
        text = {
            Column {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    ProfileAvatar(
                        name = name,
                        avatarIndex = avatarIndex,
                        size = 62.dp,
                        kids = kids
                    )
                    Spacer(Modifier.width(14.dp))
                    OutlinedTextField(
                        value = name,
                        onValueChange = { name = it.take(20) },
                        label = { Text(stringResource(R.string.profile_name)) },
                        placeholder = { Text(stringResource(R.string.profile_name_hint)) },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Text),
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(Modifier.height(16.dp))
                Text(
                    text = stringResource(R.string.profile_color),
                    style = MaterialTheme.typography.labelLarge
                )
                Spacer(Modifier.height(8.dp))
                FlowRow(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    AvatarPalette.indices.forEach { index ->
                        ColorDot(
                            index = index,
                            selected = avatarIndex == index,
                            onClick = { avatarIndex = index }
                        )
                    }
                }
                Spacer(Modifier.height(16.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            text = stringResource(R.string.profile_kids),
                            style = MaterialTheme.typography.titleSmall
                        )
                        Text(
                            text = stringResource(R.string.profile_kids_desc),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                    Switch(checked = kids, onCheckedChange = { kids = it })
                }
            }
        },
        confirmButton = {
            TextButton(
                enabled = name.isNotBlank(),
                onClick = {
                    val base = initial ?: Profile()
                    onSave(
                        base.copy(
                            name = name.trim(),
                            avatarIndex = avatarIndex,
                            kids = kids
                        )
                    )
                }
            ) {
                Text(stringResource(R.string.profile_save))
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text(stringResource(R.string.action_cancel))
            }
        }
    )
}

@Composable
private fun ColorDot(index: Int, selected: Boolean, onClick: () -> Unit) {
    val (start, end) = AvatarPalette[index]
    FocusableCard(
        onClick = onClick,
        modifier = Modifier.size(42.dp),
        shape = CircleShape,
        focusedScale = 1.14f
    ) {
        Box(
            Modifier
                .fillMaxSize()
                .background(Brush.linearGradient(listOf(start, end)), CircleShape),
            contentAlignment = Alignment.Center
        ) {
            if (selected) {
                Icon(
                    Icons.Rounded.Check,
                    contentDescription = null,
                    tint = Color.White
                )
            }
        }
    }
}
