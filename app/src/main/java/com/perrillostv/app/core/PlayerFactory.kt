package com.perrillostv.app.core

import android.content.Context
import androidx.media3.datasource.DefaultDataSource
import androidx.media3.datasource.DefaultHttpDataSource
import androidx.media3.exoplayer.DefaultLoadControl
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory

/**
 * ExoPlayer afinado para IPTV: arranque rápido, menos buffer inicial y
 * timeouts cortos para no quedarse colgado en canales caídos.
 */
object PlayerFactory {

    private const val USER_AGENT = "VLC/3.0.20 LibVLC/3.0.20"

    fun build(context: Context, live: Boolean): ExoPlayer {
        val appContext = context.applicationContext
        val httpFactory = DefaultHttpDataSource.Factory()
            .setUserAgent(USER_AGENT)
            .setConnectTimeoutMs(if (live) 8_000 else 12_000)
            .setReadTimeoutMs(if (live) 12_000 else 20_000)
            .setAllowCrossProtocolRedirects(true)
        val dataSourceFactory = DefaultDataSource.Factory(appContext, httpFactory)
        val mediaSourceFactory = DefaultMediaSourceFactory(appContext)
            .setDataSourceFactory(dataSourceFactory)
        val loadControl = DefaultLoadControl.Builder()
            .setBufferDurationsMs(
                if (live) 6_000 else 30_000,
                if (live) 20_000 else 90_000,
                if (live) 800 else 1_500,
                2_000
            )
            .build()
        return ExoPlayer.Builder(appContext)
            .setMediaSourceFactory(mediaSourceFactory)
            .setLoadControl(loadControl)
            .build()
            .apply { playWhenReady = true }
    }
}
