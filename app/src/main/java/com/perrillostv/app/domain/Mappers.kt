package com.perrillostv.app.domain

import com.perrillostv.app.data.model.SeriesDto
import com.perrillostv.app.data.model.VodStreamDto
import com.perrillostv.app.data.remote.XtreamUrls
import com.perrillostv.app.domain.model.MediaCard
import com.perrillostv.app.domain.model.MediaKind
import com.perrillostv.app.util.addedEpoch
import com.perrillostv.app.util.ratingText

fun VodStreamDto.toCard(baseUrl: String = ""): MediaCard? {
    val id = streamId?.takeIf { it.isNotBlank() } ?: return null
    return MediaCard(
        id = id,
        title = displayName,
        image = XtreamUrls.images(baseUrl, streamIcon),
        rating = ratingText(rating),
        added = addedEpoch(added),
        categoryId = categoryId.orEmpty(),
        kind = MediaKind.MOVIE,
        extension = containerExtension
    )
}

fun SeriesDto.toCard(baseUrl: String = ""): MediaCard? {
    val id = seriesId?.takeIf { it.isNotBlank() } ?: return null
    return MediaCard(
        id = id,
        title = displayName,
        image = XtreamUrls.images(baseUrl, cover),
        rating = ratingText(rating),
        added = 0L,
        categoryId = categoryId.orEmpty(),
        kind = MediaKind.SERIES
    )
}
