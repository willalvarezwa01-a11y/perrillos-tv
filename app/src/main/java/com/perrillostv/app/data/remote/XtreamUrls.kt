package com.perrillostv.app.data.remote

import com.perrillostv.app.core.AppConstants
import com.perrillostv.app.data.model.Session

object XtreamUrls {

    fun normalizeBase(raw: String): String {
        var value = raw.trim()
        if (value.isEmpty()) return value
        if (!value.startsWith("http://", true) && !value.startsWith("https://", true)) {
            value = "http://$value"
        }
        return value.trimEnd('/')
    }

    fun images(base: String, raw: String?): String? {
        val value = raw?.trim().orEmpty()
        if (value.isEmpty()) return null
        val lower = value.lowercase()
        if (lower.startsWith("http://") || lower.startsWith("https://")) return value
        if (value.startsWith("//")) return "https:$value"
        val server = normalizeBase(base)
        if (server.isEmpty()) return value
        return if (value.startsWith("/")) "$server$value" else "$server/$value"
    }

    fun live(
        session: Session,
        streamId: String,
        format: String = AppConstants.LIVE_FORMAT
    ): String =
        "${session.serverUrl}/live/${session.username}/${session.password}/$streamId.$format"

    fun movie(session: Session, streamId: String, extension: String?): String =
        "${session.serverUrl}/movie/${session.username}/${session.password}/$streamId.${cleanExt(extension)}"

    fun episode(session: Session, episodeId: String, extension: String?): String =
        "${session.serverUrl}/series/${session.username}/${session.password}/$episodeId.${cleanExt(extension)}"

    private fun cleanExt(ext: String?): String {
        val value = ext?.trim()?.removePrefix(".").orEmpty()
        return value.ifBlank { "mp4" }
    }
}
