'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // liked_songs
    await queryInterface.createTable('liked_songs', {
      user_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      song_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'songs', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addConstraint('liked_songs', {
      fields: ['user_id', 'song_id'],
      type: 'primary key',
      name: 'pk_liked_songs',
    });

    // followed_artists
    await queryInterface.createTable('followed_artists', {
      user_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      artist_id: {
        type: Sequelize.UUID, allowNull: false,
        references: { model: 'artists', key: 'id' },
        onUpdate: 'CASCADE', onDelete: 'CASCADE',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.NOW },
    });
    await queryInterface.addConstraint('followed_artists', {
      fields: ['user_id', 'artist_id'],
      type: 'primary key',
      name: 'pk_followed_artists',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('liked_songs');
    await queryInterface.dropTable('followed_artists');
  },
};
