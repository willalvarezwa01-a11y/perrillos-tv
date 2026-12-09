package com.perrillostv.app.ui.player

import android.graphics.Color as AndroidColor
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Forward10
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Replay10
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import com.perrillostv.app.R
import com.perrillostv.app.core.PlayerFactory
import com.perrillostv.app.core.ServiceLocator
import com.perrillostv.app.ui.components.BrandButton
import com.perrillostv.app.ui.components.CircleIconButton
import com.perrillostv.app.ui.components.PlayerIconButton
import com.perrillostv.app.ui.theme.Coral
import com.perrillostv.app.util.formatClock
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun PlayerScreen(
    url: String,
    title: String,
    contentId: String,
    contentType: String,
    startMs: Long,
    image: String?,
    parentId: String?,
    season: Int?,
    episode: Int?,
    onBack: () -> Unit
) {
    val context = LocalContext.current
    val wide = LocalConfiguration.current.screenWidthDp >= 700
    val library = ServiceLocator.library
    val activeProfile by ServiceLocator.preferences.activeProfileFlow
        .collectAsStateWithLifecycle(initialValue = null)
    val profileState = rememberUpdatedState(activeProfile)

    val exo = remember { PlayerFactory.build(context, live = false) }
    var isPlaying by remember { mutableStateOf(false) }
    var buffering by remember { mutableStateOf(true) }
    var hasError by remember { mutableStateOf(false) }
    var osdVisible by remember { mutableStateOf(true) }
    var osdNonce by remember { mutableIntStateOf(0) }
    var positionMs by remember { mutableLongStateOf(0L) }
    var durationMs by remember { mutableLongStateOf(0L) }
    var scrubFraction by remember { mutableStateOf<Float?>(null) }
    var retryToken by remember { mutableIntStateOf(0) }
    val rootFocus = remember { FocusRequester() }

    fun showOsd() {
        osdVisible = true
        osdNonce++
    }

    fun persistProgress() {
        val profileId = profileState.value?.id ?: return
        val duration = durationMs.takeIf { it > 0L } ?: return
        val position = positionMs.takeIf { it > 0L } ?: return
        ServiceLocator.appScope.launch {
            library.saveProgress(
                profileId = profileId,
                contentId = contentId,
                type = contentType,
                name = title,
                image = image,
                positionMs = position.coerceAtMost(duration),
                durationMs = duration,
                parentId = parentId,
                season = season,
                episode = episode
            )
        }
    }

    DisposableEffect(exo) {
        val listener = object : Player.Listener {
            override fun onIsPlayingChanged(playing: Boolean) {
                isPlaying = playing
                if (playing) {
                    osdVisible = true
                    osdNonce++
                }
            }

            override fun onPlaybackStateChanged(playbackState: Int) {
                buffering = playbackState == Player.STATE_BUFFERING
                val duration = exo.duration
                if (duration > 0L) durationMs = duration
                if (playbackState == Player.STATE_READY) hasError = false
            }

            override fun onPlayerError(error: PlaybackException) {
                hasError = true
                buffering = false
                osdVisible = true
                osdNonce++
            }
        }
        exo.addListener(listener)
        onDispose {
            val profileId = profileState.value?.id
            val duration = exo.duration
            val position = exo.currentPosition
            if (profileId != null && duration > 0L && position > 0L) {
                val finalPosition = position.coerceAtMost(duration)
                ServiceLocator.appScope.launch {
                    library.saveProgress(
                        profileId = profileId,
                        contentId = contentId,
                        type = contentType,
                        name = title,
                        image = image,
                        positionMs = finalPosition,
                        durationMs = duration,
                        parentId = parentId,
                        season = season,
                        episode = episode
                    )
                }
            }
            exo.removeListener(listener)
            exo.release()
        }
    }

    LaunchedEffect(retryToken) {
        if (url.isBlank()) {
            hasError = true
            buffering = false
            return@LaunchedEffect
        }
        hasError = false
        buffering = true
        val resumeAt = if (retryToken == 0) startMs.coerceAtLeast(0L) else positionMs
        exo.setMediaItem(MediaItem.fromUri(url), resumeAt)
        exo.prepare()
        exo.playWhenReady = true
    }

    LaunchedEffect(exo, contentId) {
        var ticks = 0
        while (true) {
            delay(500)
            val duration = exo.duration
            if (duration > 0L && duration != durationMs) durationMs = duration
            positionMs = exo.currentPosition.coerceAtLeast(0L)
            ticks++
            if (ticks % 10 == 0) persistProgress()
        }
    }

    LaunchedEffect(osdVisible, isPlaying, hasError, osdNonce) {
        if (osdVisible && isPlaying && !hasError) {
            delay(5000)
            osdVisible = false
        }
    }

    LaunchedEffect(osdVisible) {
        if (!osdVisible) runCatching { rootFocus.requestFocus() }
    }

    LaunchedEffect(Unit) { rootFocus.requestFocus() }

    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_STOP -> exo.pause()
                Lifecycle.Event.ON_START -> {
                    if (!hasError && exo.playbackState != Player.STATE_IDLE) exo.play()
                }
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    val view = LocalView.current
    DisposableEffect(view) {
        view.keepScreenOn = true
        onDispose { view.keepScreenOn = false }
    }

    BackHandler {
        persistProgress()
        onBack()
    }

    fun seekBy(deltaMs: Long) {
        // Se lee la duración viva del reproductor: algunos episodios tardan en
        // informarla y antes el salto quedaba deshabilitado.
        val duration = exo.duration.takeIf { it > 0L } ?: durationMs
        if (duration > 0L) durationMs = duration
        val target = if (duration > 0L) {
            (positionMs + deltaMs).coerceIn(0L, duration)
        } else {
            (positionMs + deltaMs).coerceAtLeast(0L)
        }
        exo.seekTo(target)
        positionMs = target
        showOsd()
    }

    var lastSeekAt by remember { mutableLongStateOf(0L) }

    fun seekStep(deltaMs: Long, repeating: Boolean) {
        if (repeating) {
            val now = System.currentTimeMillis()
            if (now - lastSeekAt < 150L) return
            lastSeekAt = now
        } else {
            lastSeekAt = 0L
        }
        seekBy(deltaMs)
    }

    Box(
        Modifier
            .fillMaxSize()
            .background(Color.Black)
            .focusRequester(rootFocus)
            .focusable()
            .onPreviewKeyEvent { event ->
                if (event.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                val repeating = event.nativeKeyEvent.repeatCount > 0
                when (event.key) {
                    Key.DirectionLeft -> {
                        seekStep(-10_000L, repeating)
                        true
                    }
                    Key.DirectionRight -> {
                        seekStep(10_000L, repeating)
                        true
                    }
                    Key.MediaRewind -> {
                        seekStep(-30_000L, repeating)
                        true
                    }
                    Key.MediaFastForward -> {
                        seekStep(30_000L, repeating)
                        true
                    }
                    Key.MediaPlayPause -> {
                        if (!repeating) {
                            exo.playWhenReady = !exo.playWhenReady
                            showOsd()
                        }
                        true
                    }
                    Key.DirectionCenter, Key.Enter, Key.Spacebar -> {
                        if (!repeating) {
                            if (osdVisible) exo.playWhenReady = !exo.playWhenReady else showOsd()
                        }
                        true
                    }
                    Key.DirectionUp -> {
                        if (!repeating) showOsd()
                        true
                    }
                    Key.DirectionDown -> {
                        if (!repeating) {
                            if (osdVisible) osdVisible = false else showOsd()
                        }
                        true
                    }
                    else -> false
                }
            }
    ) {
        AndroidView(
            factory = { ctx ->
                PlayerView(ctx).apply {
                    useController = false
                    resizeMode = AspectRatioFrameLayout.RESIZE_MODE_FIT
                    setShutterBackgroundColor(AndroidColor.BLACK)
                    player = exo
                }
            },
            update = { playerView ->
                if (playerView.player !== exo) playerView.player = exo
            },
            modifier = Modifier.fillMaxSize()
        )

        // Toque en pantalla (teléfono/tablet) para recuperar los controles.
        Box(
            Modifier
                .fillMaxSize()
                .pointerInput(Unit) {
                    detectTapGestures { showOsd() }
                }
        )

        if (buffering && !hasError) {
            CircularProgressIndicator(
                color = Coral,
                modifier = Modifier
                    .align(Alignment.Center)
                    .size(52.dp)
            )
        }

        if (hasError) {
            Column(
                Modifier
                    .align(Alignment.Center)
                    .padding(32.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    text = stringResource(R.string.playback_error),
                    style = MaterialTheme.typography.titleLarge,
                    color = Color.White
                )
                Spacer(Modifier.height(14.dp))
                BrandButton(
                    text = stringResource(R.string.action_retry),
                    onClick = {
                        retryToken++
                        showOsd()
                    }
                )
            }
        }

        AnimatedVisibility(
            visible = osdVisible,
            enter = fadeIn(),
            exit = fadeOut()
        ) {
            Box(Modifier.fillMaxSize()) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .height(if (wide) 180.dp else 150.dp)
                        .align(Alignment.TopCenter)
                        .background(
                            Brush.verticalGradient(
                                listOf(Color.Black.copy(alpha = 0.72f), Color.Transparent)
                            )
                        )
                )
                Row(
                    Modifier
                        .fillMaxWidth()
                        .align(Alignment.TopStart)
                        .windowInsetsPadding(
                            WindowInsets.safeDrawing.only(
                                WindowInsetsSides.Top + WindowInsetsSides.Horizontal
                            )
                        )
                        .padding(
                            horizontal = if (wide) 44.dp else 20.dp,
                            vertical = if (wide) 24.dp else 14.dp
                        ),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    CircleIconButton(
                        icon = Icons.Rounded.ArrowBack,
                        contentDescription = stringResource(R.string.player_back),
                        onClick = {
                            persistProgress()
                            onBack()
                        }
                    )
                    Spacer(Modifier.width(if (wide) 20.dp else 14.dp))
                    Column(Modifier.weight(1f)) {
                        Text(
                            text = title.ifBlank { stringResource(R.string.app_name) },
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        val subtitle = when {
                            season != null && episode != null ->
                                stringResource(R.string.detail_season, season) +
                                    " · " + stringResource(R.string.detail_episode, episode)
                            else -> null
                        }
                        if (subtitle != null) {
                            Text(
                                text = subtitle,
                                style = MaterialTheme.typography.bodySmall,
                                color = Color.White.copy(alpha = 0.7f)
                            )
                        }
                    }
                }

                if (!hasError) {
                    Box(
                        Modifier
                            .fillMaxWidth()
                            .height(if (wide) 260.dp else 220.dp)
                            .align(Alignment.BottomCenter)
                            .background(
                                Brush.verticalGradient(
                                    listOf(Color.Transparent, Color.Black.copy(alpha = 0.82f))
                                )
                            )
                    )
                    Column(
                        Modifier
                            .fillMaxWidth()
                            .align(Alignment.BottomCenter)
                            .windowInsetsPadding(
                                WindowInsets.safeDrawing.only(
                                    WindowInsetsSides.Bottom + WindowInsetsSides.Horizontal
                                )
                            )
                            .padding(
                                horizontal = if (wide) 56.dp else 22.dp,
                                vertical = if (wide) 26.dp else 16.dp
                            )
                    ) {
                        val duration = durationMs.coerceAtLeast(0L)
                        val fraction = scrubFraction
                            ?: if (duration > 0L) (positionMs.toFloat() / duration).coerceIn(0f, 1f) else 0f
                        val shownPosition = if (scrubFraction != null) {
                            (duration * scrubFraction!!).toLong()
                        } else {
                            positionMs
                        }
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = formatClock(shownPosition),
                                style = MaterialTheme.typography.labelMedium,
                                color = Color.White.copy(alpha = 0.85f)
                            )
                            Slider(
                                value = fraction,
                                onValueChange = {
                                    scrubFraction = it
                                    showOsd()
                                },
                                onValueChangeFinished = {
                                    if (duration > 0L && scrubFraction != null) {
                                        val target = (duration * scrubFraction!!).toLong()
                                        exo.seekTo(target)
                                        positionMs = target
                                    }
                                    scrubFraction = null
                                    showOsd()
                                },
                                colors = SliderDefaults.colors(
                                    thumbColor = Coral,
                                    activeTrackColor = Coral,
                                    inactiveTrackColor = Color.White.copy(alpha = 0.28f)
                                ),
                                modifier = Modifier
                                    .weight(1f)
                                    .padding(horizontal = if (wide) 20.dp else 12.dp)
                            )
                            Text(
                                text = formatClock(duration),
                                style = MaterialTheme.typography.labelMedium,
                                color = Color.White.copy(alpha = 0.85f)
                            )
                        }
                        Spacer(Modifier.height(if (wide) 16.dp else 8.dp))
                        Row(
                            Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            SeekAction(
                                icon = Icons.Rounded.Replay10,
                                label = "10 s",
                                size = if (wide) 56.dp else 48.dp,
                                iconSize = if (wide) 26.dp else 22.dp,
                                onClick = { seekBy(-10_000L) }
                            )
                            Spacer(Modifier.width(if (wide) 64.dp else 36.dp))
                            PlayerIconButton(
                                icon = if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                                contentDescription = stringResource(R.string.live_play_pause),
                                size = if (wide) 68.dp else 60.dp,
                                iconSize = if (wide) 38.dp else 32.dp,
                                onClick = {
                                    exo.playWhenReady = !exo.playWhenReady
                                    showOsd()
                                }
                            )
                            Spacer(Modifier.width(if (wide) 64.dp else 36.dp))
                            SeekAction(
                                icon = Icons.Rounded.Forward10,
                                label = "10 s",
                                size = if (wide) 56.dp else 48.dp,
                                iconSize = if (wide) 26.dp else 22.dp,
                                onClick = { seekBy(10_000L) }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SeekAction(
    icon: ImageVector,
    label: String,
    size: Dp,
    iconSize: Dp,
    onClick: () -> Unit
) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        PlayerIconButton(
            icon = icon,
            contentDescription = label,
            size = size,
            iconSize = iconSize,
            onClick = onClick
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = Color.White.copy(alpha = 0.7f),
            modifier = Modifier.padding(top = 5.dp)
        )
    }
}
