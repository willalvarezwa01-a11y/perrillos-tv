package com.perrillostv.app.ui.live

import android.graphics.Color as AndroidColor
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Menu
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.SkipPrevious
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material.icons.rounded.StarBorder
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import androidx.media3.common.MediaItem
import androidx.media3.common.PlaybackException
import androidx.media3.common.Player
import androidx.media3.ui.AspectRatioFrameLayout
import androidx.media3.ui.PlayerView
import com.perrillostv.app.R
import com.perrillostv.app.core.PlayerFactory
import com.perrillostv.app.core.ServiceLocator
import com.perrillostv.app.data.model.Profile
import com.perrillostv.app.data.model.Session
import com.perrillostv.app.data.remote.XtreamUrls
import com.perrillostv.app.ui.components.BrandButton
import com.perrillostv.app.ui.components.CircleIconButton
import com.perrillostv.app.ui.components.EmptyPane
import com.perrillostv.app.ui.components.ErrorPane
import com.perrillostv.app.ui.components.FocusChip
import com.perrillostv.app.ui.components.FocusableCard
import com.perrillostv.app.ui.components.LoadingPane
import com.perrillostv.app.ui.components.PlayerIconButton
import com.perrillostv.app.ui.components.RemoteImage
import com.perrillostv.app.ui.theme.Amber
import com.perrillostv.app.ui.theme.Coral
import com.perrillostv.app.ui.theme.Midnight
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun LiveTvScreen(
    session: Session,
    profile: Profile,
    initialChannelId: String? = null,
    onExit: () -> Unit
) {
    val viewModel: LiveViewModel = viewModel(
        key = "live_${profile.id}",
        factory = viewModelFactory {
            initializer {
                LiveViewModel(
                    session = session,
                    profile = profile,
                    xtream = ServiceLocator.xtream,
                    library = ServiceLocator.library,
                    preferences = ServiceLocator.preferences,
                    initialChannelId = initialChannelId
                )
            }
        }
    )
    val state by viewModel.state.collectAsStateWithLifecycle()

    val context = LocalContext.current
    val wide = LocalConfiguration.current.screenWidthDp >= 700
    val exo = remember { PlayerFactory.build(context, live = true) }
    val rootFocus = remember { FocusRequester() }
    val selectedFocus = remember { FocusRequester() }
    val listState = rememberLazyListState()

    var drawerOpen by remember { mutableStateOf(false) }
    var osdVisible by remember { mutableStateOf(true) }
    var osdNonce by remember { mutableIntStateOf(0) }
    var isPlaying by remember { mutableStateOf(false) }
    var buffering by remember { mutableStateOf(true) }
    var playbackFailed by remember { mutableStateOf(false) }
    var useTsFallback by remember { mutableStateOf(false) }
    var retryToken by remember { mutableIntStateOf(0) }
    var nowMs by remember { mutableLongStateOf(System.currentTimeMillis()) }

    fun showOsd() {
        osdVisible = true
        osdNonce++
    }

    val streamUrl = state.current?.let { channel ->
        if (useTsFallback) XtreamUrls.live(session, channel.id, "ts")
        else XtreamUrls.live(session, channel.id)
    }

    DisposableEffect(exo) {
        val listener = object : Player.Listener {
            override fun onIsPlayingChanged(playing: Boolean) {
                isPlaying = playing
            }

            override fun onPlaybackStateChanged(playbackState: Int) {
                buffering = playbackState == Player.STATE_BUFFERING
                if (playbackState == Player.STATE_READY) playbackFailed = false
            }

            override fun onPlayerError(error: PlaybackException) {
                if (useTsFallback) {
                    playbackFailed = true
                    buffering = false
                    osdVisible = true
                    osdNonce++
                } else {
                    useTsFallback = true
                }
            }
        }
        exo.addListener(listener)
        onDispose {
            exo.removeListener(listener)
            exo.release()
        }
    }

    LaunchedEffect(state.current?.id) {
        useTsFallback = false
        playbackFailed = false
    }

    LaunchedEffect(streamUrl, retryToken) {
        val target = streamUrl
        if (target.isNullOrBlank()) {
            exo.stop()
            exo.clearMediaItems()
            buffering = false
            playbackFailed = false
            return@LaunchedEffect
        }
        playbackFailed = false
        buffering = true
        exo.setMediaItem(MediaItem.fromUri(target))
        exo.prepare()
        exo.playWhenReady = true
    }

    LaunchedEffect(Unit) {
        var ticks = 0
        while (true) {
            delay(15_000)
            nowMs = System.currentTimeMillis()
            ticks++
            if (ticks % 4 == 1) viewModel.refreshEpg()
        }
    }

    LaunchedEffect(osdVisible, isPlaying, drawerOpen, playbackFailed, osdNonce) {
        if (osdVisible && isPlaying && !drawerOpen && !playbackFailed) {
            delay(6000)
            osdVisible = false
        }
    }

    LaunchedEffect(osdVisible) {
        if (!osdVisible && !drawerOpen) runCatching { rootFocus.requestFocus() }
    }

    LaunchedEffect(drawerOpen, state.selectedIndex, state.filter, state.channels.size) {
        if (drawerOpen) {
            runCatching { listState.scrollToItem(state.selectedIndex.coerceAtLeast(0)) }
            delay(90)
            runCatching { selectedFocus.requestFocus() }
        } else {
            runCatching { rootFocus.requestFocus() }
        }
    }

    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_STOP -> exo.pause()
                Lifecycle.Event.ON_START -> {
                    if (!playbackFailed && exo.playbackState != Player.STATE_IDLE) exo.play()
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

    BackHandler(enabled = drawerOpen) { drawerOpen = false }
    BackHandler(enabled = !drawerOpen) { onExit() }

    Box(
        Modifier
            .fillMaxSize()
            .background(Color.Black)
            .focusRequester(rootFocus)
            .focusable()
            .onPreviewKeyEvent { event ->
                if (event.type != KeyEventType.KeyDown) return@onPreviewKeyEvent false
                if (event.nativeKeyEvent.repeatCount > 0) return@onPreviewKeyEvent false
                if (drawerOpen) return@onPreviewKeyEvent false
                when (event.key) {
                    Key.DirectionLeft -> {
                        viewModel.prev()
                        showOsd()
                        true
                    }
                    Key.DirectionRight -> {
                        viewModel.next()
                        showOsd()
                        true
                    }
                    Key.DirectionUp -> {
                        drawerOpen = true
                        showOsd()
                        true
                    }
                    Key.DirectionDown -> {
                        if (osdVisible) osdVisible = false else {
                            drawerOpen = true
                            showOsd()
                        }
                        true
                    }
                    Key.DirectionCenter, Key.Enter, Key.Spacebar -> {
                        if (osdVisible) {
                            exo.playWhenReady = !exo.playWhenReady
                        } else {
                            showOsd()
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

        when {
            state.loading -> LoadingPane(Modifier.background(MaterialTheme.colorScheme.background))
            state.error -> ErrorPane(
                message = stringResource(R.string.error_network),
                modifier = Modifier.background(MaterialTheme.colorScheme.background),
                onRetry = { viewModel.load() }
            )
            state.channels.isEmpty() -> EmptyPane(
                text = if (state.filter == LiveViewModel.FILTER_FAV) {
                    stringResource(R.string.live_no_favorites)
                } else {
                    stringResource(R.string.error_generic)
                },
                modifier = Modifier.background(MaterialTheme.colorScheme.background)
            )
        }

        if (buffering && !playbackFailed && !state.loading && !state.error) {
            CircularProgressIndicator(
                color = Coral,
                modifier = Modifier
                    .align(Alignment.Center)
                    .size(52.dp)
            )
        }

        if (playbackFailed) {
            Column(
                Modifier
                    .align(Alignment.Center)
                    .padding(32.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    text = stringResource(R.string.live_error_playback),
                    style = MaterialTheme.typography.titleMedium,
                    color = Color.White
                )
                Spacer(Modifier.height(14.dp))
                BrandButton(
                    text = stringResource(R.string.live_retry),
                    onClick = {
                        useTsFallback = false
                        playbackFailed = false
                        retryToken++
                        showOsd()
                    }
                )
            }
        }

        AnimatedVisibility(
            visible = osdVisible && !state.loading && !state.error,
            enter = fadeIn(),
            exit = fadeOut()
        ) {
            Box(Modifier.fillMaxSize()) {
                Box(
                    Modifier
                        .fillMaxWidth()
                        .height(if (wide) 170.dp else 140.dp)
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
                            horizontal = if (wide) 40.dp else 18.dp,
                            vertical = if (wide) 22.dp else 14.dp
                        ),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    CircleIconButton(
                        icon = Icons.Rounded.ArrowBack,
                        contentDescription = stringResource(R.string.action_back),
                        onClick = onExit
                    )
                    Spacer(Modifier.width(if (wide) 20.dp else 14.dp))
                    state.current?.let { channel ->
                        LiveInfoChip(
                            channel = channel,
                            epgTitle = state.epgTitle,
                            epgRange = state.epgRange,
                            epgStart = state.epgStart,
                            epgStop = state.epgStop,
                            nowMs = nowMs,
                            modifier = Modifier.weight(1f)
                        )
                    } ?: Spacer(Modifier.weight(1f))
                    CircleIconButton(
                        icon = Icons.Rounded.Menu,
                        contentDescription = stringResource(R.string.live_open_menu),
                        onClick = {
                            drawerOpen = true
                            showOsd()
                        }
                    )
                }

                Box(
                    Modifier
                        .fillMaxWidth()
                        .height(if (wide) 250.dp else 220.dp)
                        .align(Alignment.BottomCenter)
                        .background(
                            Brush.verticalGradient(
                                listOf(Color.Transparent, Color.Black.copy(alpha = 0.84f))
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
                            horizontal = if (wide) 48.dp else 22.dp,
                            vertical = if (wide) 26.dp else 16.dp
                        )
                ) {
                    state.current?.let { channel ->
                        Text(
                            text = channel.name,
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        Text(
                            text = state.epgTitle ?: stringResource(R.string.live_no_epg),
                            style = MaterialTheme.typography.bodyMedium,
                            color = Color.White.copy(alpha = 0.75f),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        state.epgRange?.let {
                            Text(
                                text = it,
                                style = MaterialTheme.typography.labelSmall,
                                color = Color.White.copy(alpha = 0.6f)
                            )
                        }
                    }
                    Spacer(Modifier.height(if (wide) 16.dp else 12.dp))
                    Row(
                        Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        val buttonSize = if (wide) 58.dp else 52.dp
                        val iconSize = if (wide) 30.dp else 26.dp
                        PlayerIconButton(
                            icon = Icons.Rounded.SkipPrevious,
                            contentDescription = stringResource(R.string.live_prev),
                            size = buttonSize,
                            iconSize = iconSize,
                            onClick = {
                                viewModel.prev()
                                showOsd()
                            }
                        )
                        Spacer(Modifier.width(if (wide) 24.dp else 16.dp))
                        PlayerIconButton(
                            icon = if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                            contentDescription = stringResource(R.string.live_play_pause),
                            size = buttonSize,
                            iconSize = iconSize,
                            onClick = {
                                exo.playWhenReady = !exo.playWhenReady
                                showOsd()
                            }
                        )
                        Spacer(Modifier.width(if (wide) 24.dp else 16.dp))
                        PlayerIconButton(
                            icon = Icons.Rounded.SkipNext,
                            contentDescription = stringResource(R.string.live_next),
                            size = buttonSize,
                            iconSize = iconSize,
                            onClick = {
                                viewModel.next()
                                showOsd()
                            }
                        )
                        Spacer(Modifier.weight(1f))
                        val favorite = state.current?.favorite == true
                        PlayerIconButton(
                            icon = if (favorite) Icons.Rounded.Star else Icons.Rounded.StarBorder,
                            contentDescription = stringResource(
                                if (favorite) R.string.live_fav_remove else R.string.live_fav_add
                            ),
                            size = buttonSize,
                            iconSize = iconSize,
                            onClick = {
                                viewModel.toggleFavorite()
                                showOsd()
                            }
                        )
                    }
                }
            }
        }

        AnimatedVisibility(
            visible = drawerOpen,
            enter = fadeIn(),
            exit = fadeOut()
        ) {
            Box(
                Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.5f))
            )
        }

        AnimatedVisibility(
            visible = drawerOpen,
            enter = slideInHorizontally(initialOffsetX = { it }),
            exit = slideOutHorizontally(targetOffsetX = { it }),
            modifier = Modifier
                .align(Alignment.CenterEnd)
                .fillMaxHeight()
                .windowInsetsPadding(
                    WindowInsets.safeDrawing.only(
                        WindowInsetsSides.Vertical + WindowInsetsSides.End
                    )
                )
        ) {
            ChannelDrawer(
                state = state,
                listState = listState,
                selectedFocus = selectedFocus,
                onClose = { drawerOpen = false },
                onFilter = { viewModel.setFilter(it) },
                onChannel = { id ->
                    viewModel.select(id)
                    drawerOpen = false
                }
            )
        }
    }
}

@Composable
private fun LiveInfoChip(
    channel: LiveChannelUi,
    epgTitle: String?,
    epgRange: String?,
    epgStart: Long?,
    epgStop: Long?,
    nowMs: Long,
    modifier: Modifier = Modifier
) {
    Surface(
        color = Color.Black.copy(alpha = 0.5f),
        shape = RoundedCornerShape(16.dp),
        modifier = modifier
    ) {
        Row(
            Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (channel.num.isNotBlank()) {
                Surface(
                    color = Coral,
                    shape = RoundedCornerShape(6.dp)
                ) {
                    Text(
                        text = channel.num,
                        color = Color.White,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Black,
                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 2.dp)
                    )
                }
                Spacer(Modifier.width(10.dp))
            }
            Column(Modifier.weight(1f, fill = false)) {
                Text(
                    text = channel.name,
                    color = Color.White,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = epgTitle ?: stringResource(R.string.live_no_epg),
                        color = Color.White.copy(alpha = 0.75f),
                        style = MaterialTheme.typography.labelSmall,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false)
                    )
                    epgRange?.let {
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = it,
                            color = Color.White.copy(alpha = 0.55f),
                            style = MaterialTheme.typography.labelSmall
                        )
                    }
                }
                if (epgStart != null && epgStop != null && epgStop > epgStart) {
                    val seconds = nowMs / 1000L
                    val fraction = ((seconds - epgStart).toFloat() / (epgStop - epgStart).toFloat())
                        .coerceIn(0f, 1f)
                    LinearProgressIndicator(
                        progress = { fraction },
                        color = Coral,
                        trackColor = Color.White.copy(alpha = 0.2f),
                        modifier = Modifier
                            .padding(top = 5.dp)
                            .width(170.dp)
                            .height(3.dp)
                    )
                }
            }
        }
    }
}

@Composable
private fun ChannelDrawer(
    state: LiveUiState,
    listState: androidx.compose.foundation.lazy.LazyListState,
    selectedFocus: FocusRequester,
    onClose: () -> Unit,
    onFilter: (String) -> Unit,
    onChannel: (String) -> Unit
) {
    Surface(
        color = MaterialTheme.colorScheme.background,
        shadowElevation = 18.dp,
        modifier = Modifier
            .fillMaxWidth(0.88f)
            .widthIn(max = 380.dp)
            .fillMaxHeight()
    ) {
        Column(Modifier.fillMaxSize()) {
            Row(
                Modifier
                    .fillMaxWidth()
                    .padding(start = 18.dp, end = 12.dp, top = 12.dp, bottom = 4.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = stringResource(R.string.live_channels),
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Black,
                    color = MaterialTheme.colorScheme.onBackground,
                    modifier = Modifier.weight(1f)
                )
                CircleIconButton(
                    icon = Icons.Rounded.Close,
                    contentDescription = stringResource(R.string.action_close),
                    onClick = onClose
                )
            }

            LazyRow(
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                item(key = LiveViewModel.FILTER_ALL) {
                    FocusChip(
                        label = stringResource(R.string.live_all),
                        selected = state.filter == LiveViewModel.FILTER_ALL,
                        onClick = { onFilter(LiveViewModel.FILTER_ALL) }
                    )
                }
                item(key = LiveViewModel.FILTER_FAV) {
                    FocusChip(
                        label = stringResource(R.string.live_favorites),
                        selected = state.filter == LiveViewModel.FILTER_FAV,
                        onClick = { onFilter(LiveViewModel.FILTER_FAV) }
                    )
                }
                items(
                    count = state.categories.size,
                    key = { index -> state.categories[index].id }
                ) { index ->
                    val category = state.categories[index]
                    FocusChip(
                        label = category.name,
                        selected = state.filter == category.id,
                        onClick = { onFilter(category.id) }
                    )
                }
            }

            if (state.channels.isEmpty()) {
                Box(
                    Modifier
                        .fillMaxSize()
                        .padding(24.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = if (state.filter == LiveViewModel.FILTER_FAV) {
                            stringResource(R.string.live_no_favorites)
                        } else {
                            stringResource(R.string.error_generic)
                        },
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            } else {
                LazyColumn(
                    state = listState,
                    contentPadding = PaddingValues(start = 8.dp, end = 8.dp, top = 6.dp, bottom = 24.dp),
                    modifier = Modifier.fillMaxSize()
                ) {
                    items(
                        count = state.channels.size,
                        key = { index -> state.channels[index].id }
                    ) { index ->
                        val channel = state.channels[index]
                        val selected = index == state.selectedIndex
                        ChannelRow(
                            channel = channel,
                            selected = selected,
                            modifier = if (selected) Modifier.focusRequester(selectedFocus) else Modifier,
                            onClick = { onChannel(channel.id) }
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ChannelRow(
    channel: LiveChannelUi,
    selected: Boolean,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    FocusableCard(
        onClick = onClick,
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 6.dp, vertical = 3.dp),
        shape = RoundedCornerShape(14.dp),
        focusedScale = 1.01f
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .background(if (selected) Coral.copy(alpha = 0.16f) else MaterialTheme.colorScheme.surfaceVariant)
                .padding(horizontal = 12.dp, vertical = 9.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = channel.num.ifBlank { "•" },
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.width(34.dp)
            )
            RemoteImage(
                url = channel.icon,
                fallbackText = channel.name,
                modifier = Modifier
                    .size(42.dp)
                    .clip(RoundedCornerShape(10.dp))
            )
            Spacer(Modifier.width(12.dp))
            Text(
                text = channel.name,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                color = if (selected) Coral else MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f)
            )
            if (channel.favorite) {
                Icon(
                    Icons.Rounded.Star,
                    contentDescription = null,
                    tint = Amber,
                    modifier = Modifier.size(16.dp)
                )
            }
        }
    }
}
