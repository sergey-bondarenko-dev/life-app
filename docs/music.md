# Local music module

First version: local folder (read permission), tracks and embedded metadata, search/filter, user tags and mood, playlists, queue, shuffle/repeat, media controls, listening history and year export. Do not fetch music, artwork or metadata from external services automatically. Folder handles are stored in IndexedDB and permissions may need to be granted again; only the folder chosen by the user is scanned. Standard file input is a labelled fallback which makes local copies; original files never change. Persistent folder playback on Android must be verified on a real phone.

Use one native HTMLAudioElement in a shared playback service. Keep metadata parsing separate and lazy. Native Media Session controls are best effort and depend on browser support. Future audiobook/podcast mode adds resume, playback speed, sleep timer, chapters and bookmarks without a new audio engine. The music module has its own Dexie database; deployed training database is untouched.

Listening log: one ID per playback attempt, accumulate genuine listened milliseconds, checkpoint the same row every 15 seconds and on pause/seek/track handover/end. No periodic insert and no network. Use actual playback progress and elapsed wall time to filter seeks. CSV export includes stable track IDs and metadata. No automatic uploads or sync. Future sync may batch changed records with idempotent IDs, authorization and conflicts. The user must be told that browser storage can be cleared; export locally.

Collection: first entry is all music, followed by user playlists. Folder selection and import are shown on first launch without a source; later source management is in Settings. Playlists support adding several existing tracks at once.

Player: fixed-height mini player, expandable Base UI Drawer, virtual Swiper carousels, fixed square artwork, and controls. A manually selected track starts only after the slide transition finishes. Lyrics stored per track as user-provided plain text or LRC. Timestamp entries are parsed locally; positive offset shifts timestamps later. Never fetch lyrics automatically. Original audio files are never modified.
