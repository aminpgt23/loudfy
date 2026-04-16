const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');
const bcrypt = require('bcryptjs');

const User = sequelize.define('User', {
  id:           { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name:         { type: DataTypes.STRING(100), allowNull: false },
  email:        { type: DataTypes.STRING(191), allowNull: false, unique: true },
  password_hash:{ type: DataTypes.STRING(255), allowNull: true },
  role:         { type: DataTypes.ENUM('free', 'premium', 'admin'), defaultValue: 'free' },
  profile_img:  { type: DataTypes.STRING(512), allowNull: true },
  google_id:    { type: DataTypes.STRING(255), allowNull: true },
  pin_hash:     { type: DataTypes.STRING(255), allowNull: true },
  is_active:    { type: DataTypes.BOOLEAN, defaultValue: true },
  last_login_at:{ type: DataTypes.DATE, allowNull: true },
}, {
  tableName: 'users',
  hooks: {
    beforeCreate: async (user) => {
      if (user.password_hash) {
        user.password_hash = await bcrypt.hash(user.password_hash, 12);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password_hash') && user.password_hash) {
        user.password_hash = await bcrypt.hash(user.password_hash, 12);
      }
    },
  },
});

User.prototype.validatePassword = async function (plain) {
  return bcrypt.compare(plain, this.password_hash);
};

User.prototype.validatePin = async function (plain) {
  return bcrypt.compare(plain, this.pin_hash);
};

User.prototype.toSafeJSON = function () {
  const { password_hash, pin_hash, google_id, ...safe } = this.toJSON();
  return safe;
};

module.exports = User;
