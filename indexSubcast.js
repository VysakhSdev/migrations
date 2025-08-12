const mysql = require('mysql2/promise');
const mongoose = require('mongoose');

// MongoDB Schema for mt_cast (dependency for ct_id reference)
const castSchema = new mongoose.Schema({
  ct_id: { type: Number, required: true, unique: true, index: true },
  ct_name: { type: String, required: true, maxlength: 45 },
  ct_relig: { type: mongoose.Schema.Types.ObjectId, ref: 'Religion', required: true, index: true }
}, { collection: 'casts' });

const Cast = mongoose.model('Cast', castSchema);

// MongoDB Schema for mt_subcast
const subcastSchema = new mongoose.Schema({
  sct_id: { type: Number, required: true, unique: true, index: true },
  sct_name: { type: String, required: true, maxlength: 45 },
  ct_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Cast', required: true, index: true }
}, { collection: 'subcasts' });

// Create MongoDB model
const Subcast = mongoose.model('Subcast', subcastSchema);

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
async function migrateSubcastData() {
  try {
    // Connect to MySQL
    const mysqlConn = await mysql.createConnection(mysqlConfig);
    console.log('Connected to MySQL');

    // Connect to MongoDB
    await mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Connected to MongoDB');

    // Get total number of records
    const [countResult] = await mysqlConn.execute('SELECT COUNT(*) as count FROM mt_subcast');
    const totalRecords = countResult[0].count;
    console.log(`Total subcast records to migrate: ${totalRecords}`);

    // Process in batches
    for (let offset = 0; offset < totalRecords; offset += BATCH_SIZE) {
      console.log(`Processing subcast batch: ${offset} to ${offset + BATCH_SIZE}`);
      
      // Fetch batch from MySQL
      const [rows] = await mysqlConn.execute(
        `SELECT * FROM mt_subcast LIMIT ${BATCH_SIZE} OFFSET ${offset}`
      );

      // Map rows to MongoDB documents
      const mongoDocs = [];
      for (const row of rows) {
        // Find the corresponding cast _id in MongoDB based on ct_id
        const cast = await Cast.findOne({ ct_id: row.ct_id });
        if (!cast) {
          console.warn(`Cast not found for ct_id: ${row.ct_id}. Skipping subcast with sct_id: ${row.sct_id}.`);
          continue;
        }

        mongoDocs.push({
          sct_id: row.sct_id,
          sct_name: row.sct_name,
          ct_id: cast._id // Use MongoDB ObjectId instead of MySQL ct_id
        });
      }

      // Insert batch into MongoDB
      try {
        await Subcast.insertMany(mongoDocs, { ordered: false });
        console.log(`Successfully migrated subcast batch: ${offset} to ${offset + mongoDocs.length}`);
      } catch (batchError) {
        console.error(`Error in subcast batch ${offset} to ${offset + BATCH_SIZE}:`, batchError);
        // Log individual document errors but continue with other documents
        for (const doc of mongoDocs) {
          try {
            await Subcast.create(doc);
          } catch (docError) {
            console.error(`Error inserting subcast document with sct_id ${doc.sct_id}:`, docError.message);
          }
        }
      }
    }

    console.log('Subcast migration completed successfully');

    // Close connections
    await mysqlConn.end();
    await mongoose.connection.close();
  } catch (error) {
    console.error('Subcast migration failed:', error);
    if (mongoose.connection.readyState) {
      await mongoose.connection.close();
    }
    if (mysqlConn) {
      await mysqlConn.end();
    }
  }
}

// Run migration
migrateSubcastData();