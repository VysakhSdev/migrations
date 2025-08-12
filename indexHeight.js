const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_heightlist
const heightListSchema = new mongoose.Schema({
  ht_id: { type: Number, required: true, unique: true, index: true },
  ht_name: { type: String, required: false, maxlength: 45, default: '' },
  height: { type: String, required: false, maxlength: 45, default: '' }
}, { collection: 'height_lists' });

// Create MongoDB model
const HeightList = mongoose.model('HeightList', heightListSchema);

// MySQL and MongoDB connection configurations
const mysqlConfig = {
  host: 'localhost',
  user: 'root',
  password: 'Vysakh@123',
  database: 'kalyanam'
};

const mongoUri = 'mongodb+srv://ajmal:ajmal@cluster0.usycx.mongodb.net/kalyanam?retryWrites=true&w=majority&appName=Cluster0';

// Batch size for processing
const BATCH_SIZE = 40000;

// Main migration function
async function migrateHeightListData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_heightlist');
    const totalRecords = countResult[0].count;
    console.log(`Total height list records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing height list batch: ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_heightlist LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents
      const mongoDocs = rows.map(row => {
        console.log(`Preparing document: ht_id=${row.ht_id}, ht_name=${row.ht_name || ''}, height=${row.height || ''}`);
        return {
          ht_id: row.ht_id,
          ht_name: row.ht_name || '',
          height: row.height || ''
        };
      });

      // Insert batch into MongoDB
      try {
        await HeightList.insertMany(mongoDocs, { ordered: false, writeConcern: { w: 'majority' } });
        console.log(`Successfully migrated height list batch: ${offset} to ${offset + rows.length}`);
      } catch (batchError) {
        console.error(`Error in height list batch ${offset} to ${Math.min(offset + BATCH_SIZE, totalRecords)}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await HeightList.create(doc);
          } catch (docError) {
            console.error(`Error inserting height list document with ht_id ${doc.ht_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Height list migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Height list migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateHeightListData();