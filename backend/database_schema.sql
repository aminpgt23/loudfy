-- CREATE DATABASE IF NOT EXISTS loudfy;
-- USE loudfy;

-- 1. Users
CREATE TABLE IF NOT EXISTS users (
    id CHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255),
    pin VARCHAR(255),
    role ENUM('free', 'premium', 'artist', 'admin') DEFAULT 'free',
    google_id VARCHAR(255) UNIQUE,
    profile_img VARCHAR(255),
    last_login_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Artists
CREATE TABLE IF NOT EXISTS artists (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) UNIQUE, -- If artist has a user account
    name VARCHAR(255) NOT NULL,
    bio TEXT,
    image_url VARCHAR(255),
    banner_url VARCHAR(255),
    is_verified BOOLEAN DEFAULT FALSE,
    monthly_listeners INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 3. Albums
CREATE TABLE IF NOT EXISTS albums (
    id CHAR(36) PRIMARY KEY,
    artist_id CHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    release_date DATE,
    cover_url VARCHAR(255),
    cover_color VARCHAR(10) DEFAULT '#1a1a2e',
    type ENUM('album', 'single', 'ep') DEFAULT 'album',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (artist_id) REFERENCES artists(id) ON DELETE CASCADE
);

-- 4. Songs
CREATE TABLE IF NOT EXISTS songs (
    id CHAR(36) PRIMARY KEY,
    album_id CHAR(36),   -- Nullable if it's a standalone single
    artist_id CHAR(36) NOT NULL,
    title VARCHAR(255) NOT NULL,
    duration_sec INT NOT NULL DEFAULT 0,
    stream_key VARCHAR(255) NOT NULL, -- S3/MinIO Key
    cover_url VARCHAR(255),
    is_premium BOOLEAN DEFAULT FALSE,
    lyrics TEXT,
    play_count INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE SET NULL,
    FOREIGN KEY (artist_id) REFERENCES artists(id) ON DELETE CASCADE
);
-- FULLTEXT INDEX for search feature
ALTER TABLE songs ADD FULLTEXT(title);

-- 5. Playlists
CREATE TABLE IF NOT EXISTS playlists (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    cover_url VARCHAR(255),
    is_public BOOLEAN DEFAULT TRUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 6. Playlist_Songs (Junction Table)
CREATE TABLE IF NOT EXISTS playlist_songs (
    playlist_id CHAR(36) NOT NULL,
    song_id CHAR(36) NOT NULL,
    position INT DEFAULT 0,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (playlist_id, song_id),
    FOREIGN KEY (playlist_id) REFERENCES playlists(id) ON DELETE CASCADE,
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
);

-- 7. Liked_Songs (Junction Table)
CREATE TABLE IF NOT EXISTS liked_songs (
    user_id CHAR(36) NOT NULL,
    song_id CHAR(36) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, song_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
);

-- 8. Followed_Artists (Junction Table)
CREATE TABLE IF NOT EXISTS followed_artists (
    user_id CHAR(36) NOT NULL,
    artist_id CHAR(36) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, artist_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (artist_id) REFERENCES artists(id) ON DELETE CASCADE
);

-- 9. Listening_History
CREATE TABLE IF NOT EXISTS listening_history (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    song_id CHAR(36) NOT NULL,
    duration_listened_sec INT DEFAULT 0,
    completed BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
);

-- 10. Downloads
CREATE TABLE IF NOT EXISTS downloads (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    song_id CHAR(36) NOT NULL,
    quality ENUM('96', '160', '320') DEFAULT '160',
    status ENUM('pending', 'downloading', 'completed', 'failed') DEFAULT 'completed',
    downloaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
);

-- 11. Payment_Accounts (Bank/E-Wallet Info for Artists)
CREATE TABLE IF NOT EXISTS payment_accounts (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    bank_code VARCHAR(50) NOT NULL,
    account_number_enc TEXT NOT NULL, -- AES encrypted
    account_name VARCHAR(255) NOT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 12. Transactions (Sedekah, Tips, and Disbursements)
CREATE TABLE IF NOT EXISTS transactions (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    type ENUM('subscription', 'transfer', 'refund') NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status ENUM('pending', 'processing', 'completed', 'failed', 'reversed') DEFAULT 'pending',
    external_id VARCHAR(255) UNIQUE, -- ID from payment gateway (Xendit)
    payment_account_id CHAR(36),
    note TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (payment_account_id) REFERENCES payment_accounts(id) ON DELETE SET NULL
);

-- Note: The migrationStorageTableName 'sequelize_meta' is omitted 
-- since we are bypassing Sequelize. If you ever want to run Sequelize 
-- migrations again, it will recreate 'SequelizeMeta' on its own.
