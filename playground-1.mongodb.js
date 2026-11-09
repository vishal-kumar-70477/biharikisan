use("test");

// q1

db.users.find({
    city:"Delhi"
});

// q2

db.users.find({
    age:{$gt:25}
});

// q3
db.users.find({
    age:{$lte:30}
});

// q4
db.users.find({
    city:{$ne:"Mumbai"}
});

// q5 
db.users.find({
    $and:[{age:{$gt:20}},{age:{$lt:30}}]
});

// q6
db.users.find({},{_id:0,name:1,email:1});

// q7
db.users.find({
    name:{$regex:"^r",$options:"i"}
})

// q8
db.users.find({
    email:{
        $regex:"gmail"
    }
})

// q9
db.users.find({
    city:{
        $exists:true
    }
})

// q10
db.users.find({
    phone:{
        $exists:false
    }
});

// q11
db.users.find().sort({age:1})

// q12
db.users.find().sort({age:-1});

// q13
db.users.find().limit(5);

// q14
db.users.find().skip(2).limit(5);

