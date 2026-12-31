'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_transactions_type" ADD VALUE IF NOT EXISTS 'transfer';
      ALTER TYPE "enum_transactions_category" ADD VALUE IF NOT EXISTS 'Traslado';
    `);

    await queryInterface.addColumn('transactions', 'account', {
      type: Sequelize.STRING(32),
      allowNull: true
    });
    await queryInterface.addColumn('transactions', 'from_account', {
      type: Sequelize.STRING(32),
      allowNull: true
    });
    await queryInterface.addColumn('transactions', 'to_account', {
      type: Sequelize.STRING(32),
      allowNull: true
    });
  },

  async down(queryInterface) {
    const [transfers] = await queryInterface.sequelize.query(`
      SELECT COUNT(*) AS count
      FROM transactions
      WHERE type::text = 'transfer' OR category::text = 'Traslado'
    `);

    if (Number(transfers[0].count) > 0) {
      throw new Error('No se puede revertir esta migración mientras existan traslados registrados.');
    }

    await queryInterface.removeColumn('transactions', 'account');
    await queryInterface.removeColumn('transactions', 'from_account');
    await queryInterface.removeColumn('transactions', 'to_account');

    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_transactions_type" RENAME TO "enum_transactions_type_old";
      CREATE TYPE "enum_transactions_type" AS ENUM ('income', 'expense');
      ALTER TABLE "transactions"
        ALTER COLUMN "type" TYPE "enum_transactions_type"
        USING "type"::text::"enum_transactions_type";
      DROP TYPE "enum_transactions_type_old";

      ALTER TYPE "enum_transactions_category" RENAME TO "enum_transactions_category_old";
      CREATE TYPE "enum_transactions_category" AS ENUM (
        'Comida', 'Transporte', 'Ocio', 'Sueldo', 'Servicios', 'Salud', 'Educación', 'Otros'
      );
      ALTER TABLE "transactions"
        ALTER COLUMN "category" TYPE "enum_transactions_category"
        USING "category"::text::"enum_transactions_category";
      DROP TYPE "enum_transactions_category_old";
    `);
  }
};
