require('dotenv').config();

module.exports = {
  development: {
    username: process.env.MYSQL_USER     || 'loudfy_user',
    password: process.env.MYSQL_PASSWORD || 'loudfy_pass',
    database: process.env.MYSQL_DB       || 'loudfy',
    host:     process.env.MYSQL_HOST     || '127.0.0.1',
    port:     parseInt(process.env.MYSQL_PORT) || 3306,
    dialect:  'mysql',
    migrationStorageTableName: 'sequelize_meta',
    dialectOptions: {
      charset: 'utf8mb4',
    },
  },
  production: {
    username: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DB,
    host:     process.env.MYSQL_HOST,
    port:     parseInt(process.env.MYSQL_PORT) || 3306,
    dialect:  'mysql',
    dialectOptions: {
      charset: 'utf8mb4',
      ssl: { rejectUnauthorized: false },
    },
  },
};
