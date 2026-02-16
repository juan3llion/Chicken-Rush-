// Servicio de Usuarios
class UserService {
  constructor(db) {
    this.db = db;
  }

  async getUser(id) {
    return await this.db.query(`SELECT * FROM users WHERE id = ${id}`);
  }
}
