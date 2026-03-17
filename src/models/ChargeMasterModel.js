/*
 * @Author: Vishalshinde@novaklickglobal.com
 * @Date: 2026-02-23 10:23:26
 * @Description: Model for charges master table
 */
const { DataTypes } = require('sequelize');
const sequelize = require('../config/dbConnect');
const ChargesMaster = sequelize.define('10_4_charges_master', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    charge_type: {
        type: DataTypes.STRING(15),
    },
    basic_charge: DataTypes.INTEGER,
    sponsor_logo_charge: DataTypes.INTEGER,
    video_link_charge: DataTypes.INTEGER,
    min_sponsorship_charge: DataTypes.INTEGER,

    presenter_audio0_charge: DataTypes.INTEGER,
    presenter_audio1_charge: DataTypes.INTEGER,
    presenter_audio2_charge: DataTypes.INTEGER,
    presenter_audio3_charge: DataTypes.INTEGER,
    presenter_audio4_charge: DataTypes.INTEGER,
    presenter_audio5_charge: DataTypes.INTEGER,

    presenter_audio_video0_charge: DataTypes.INTEGER,
    presenter_audio_video1_charge: DataTypes.INTEGER,
    presenter_audio_video2_charge: DataTypes.INTEGER,
    presenter_audio_video3_charge: DataTypes.INTEGER,
    presenter_audio_video4_charge: DataTypes.INTEGER,
    presenter_audio_video5_charge: DataTypes.INTEGER,
    last_modified_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
    },
    last_modified_datetime: {
        type: DataTypes.STRING(30),
        allowNull: true,
    },
    created: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
    },

},
    {
        tableName: "10_4_charges_master",
        timestamps: false,
    }
);

module.exports = ChargesMaster;