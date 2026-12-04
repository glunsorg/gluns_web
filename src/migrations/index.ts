import * as migration_20261203_143637 from './20261203_143637';
import * as migration_20261204_085650_add_duplicate_check from './20261204_085650_add_duplicate_check';

export const migrations = [
  {
    up: migration_20261203_143637.up,
    down: migration_20261203_143637.down,
    name: '20261203_143637',
  },
  {
    up: migration_20261204_085650_add_duplicate_check.up,
    down: migration_20261204_085650_add_duplicate_check.down,
    name: '20261204_085650_add_duplicate_check'
  },
];
