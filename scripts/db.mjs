// A small D1-compatible adapter so local tests and the Worker run the same SQL.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';

export function localDatabase(filename) {
  const sql = new DatabaseSync(filename);
  sql.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;');
  for (const part of ['auth','catalog','tickets']) {
    sql.exec(readFileSync(new URL('../server/'+part+'.sql',import.meta.url),'utf8'));
  }
  function prepare(query) {
    const stmt=sql.prepare(query);
    function bind(...args) {
      function run() {
        const res=stmt.run(...args);
        return {success:true,meta:{changes:res.changes,last_row_id:res.lastInsertRowid},results:[]};
      }
      return {bind,execute:run,run:async()=>run(),
        first:async key=>{const row=stmt.get(...args);return (key?row?.[key]:row)??null;},
        all:async ()=>({results:stmt.all(...args),success:true})};
    }
    return bind();
  }
  return {prepare,close:()=>sql.close(),async batch(statements){
    sql.exec('BEGIN IMMEDIATE');
    try{
      const replies=statements.map(s=>s.execute());
      sql.exec('COMMIT');
      return replies;
    }catch(error){sql.exec('ROLLBACK');throw error;}
  }};
}
