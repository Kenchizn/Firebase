
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signOut
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";
import { getDatabase, ref, set, onValue } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyAPl8C6hBIClRCw_I4jO6-rlfKVwZo9xP0",
  authDomain: "my-bank-19edb.firebaseapp.com",
  projectId: "my-bank-19edb",
  storageBucket: "my-bank-19edb.firebasestorage.app",
  databaseURL: "https://my-bank-19edb-default-rtdb.firebaseio.com",
  messagingSenderId: "1006946936388",
  appId: "1:1006946936388:web:dbc39d9eeb1664fa13fe11"
};



export default class FirebaseBank {
  current_user = null

  constructor() {
    this.app = initializeApp(firebaseConfig);
    this.auth = getAuth(this.app);
    this.provider = new GoogleAuthProvider();
    this.database = getDatabase(this.app);
  }


  registerWithEmailAndPassword(fullname, email, password) {
    if (fullname == "" || email == "" || password == "") {
      return {
        status: false,
        message: "All Inputs Fields Required"
      }
    }

    return createUserWithEmailAndPassword(this.auth, email, password)
      .then((userCredential) => {
        const user = userCredential.user;
        console.log(user);

        //save user to db
        this.saveUsertoDB(user, fullname)

        return {
          status: true,
          message: "Account created successfully",
          data: user
        }
      })
      .catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;
        console.log(errorMessage);

        return {
          status: false,
          message: errorMessage
        }

      });
  }


  registerWithGoogle() {

    return signInWithPopup(this.auth, this.provider)
      .then((result) => {
        const user = result.user;
        return {
          status: true,
          message: "Account created successfully",
          data: user
        }
      })
      .catch((error) => {
        const errorMessage = error.message;
        console.log(errorMessage);

        return {
          status: false,
          message: errorMessage
        }
      })
  }

  loginWithEmailAndPassword(email, password) {
    if (email == "" || password == "") {
      return {
        status: false,
        message: "All Inputs Fields Required"
      }
    }

    return signInWithEmailAndPassword(this.auth, email, password)
      .then((userCredential) => {
        //Signed in
        const user = userCredential.user;
        return {
          status: true,
          message: "Login Successful",
          data: user
        }
      })
      .catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;

        return {
          status: false,
          message: errorMessage
        }

      });

  }

  resetPassword() {
    return sendPasswordResetEmail(this.auth, email)
      .then(() => {
        return {
        status: true,
        message: "Password reset link sent"
      }
      })
      .catch((error) => {
        const errorCode = error.code;
        const errorMessage = error.message;
      });
  }

  checkUserAuth() {
    let result = new Promise((resolve) => {
      onAuthStateChanged(this.auth, (user) => {
        if (user) {
          this.getUserById(user.uid)
            .then((res) => {
              resolve({ status: true, data: user })
            })
        }
        else {
          resolve({ status: false })
        }
      })
    })
    return result
  }

  userPin(pin){
    if (!pin || pin.toString().length<4){
       return {
        status: false,
        message: "Incorrect password"
      }
    }
  }
  logout(){
    signOut(this.auth)
      .then(() => {
        window.location.href = "./index.html"
      }).catch((error) => {
        console.log("An error occured");

      });
  }

  saveUsertoDB(user, fullname) {
  
    let userId = user.uid
    let imageUrl = user.photoUrl ?? null
    let email = user.email
    let balance = 0.0
    let rand = Math.round(Math.random() * 100000000)
    let account_no = "20"+rand
    let pin = null


    const userRef = ref(this.database, 'users/' + userId)
    set(userRef, {
      userId,
      fullname,
      email,
      imageUrl: imageUrl,
      balance,
      account_no,
      pin: pin
    })
  }


  getUserById(uid) {
    const userRef = ref(this.database, "users/" + uid)
    let res = new Promise((resolve) => {
      onValue(userRef, (snapshot) => {
        const data = snapshot.val();

        //set current user
        this.current_user = data
        resolve(data)
      });
    })
    return res
  }

  performDeposit(amount) {
    if (amount < 1) {
      return {
        status: false,
        message: "Invalid amount"
      }
    }
    if (!pin){
      return{
        status: false,
        message: "Incorrect password"
      }
    }
    //
    let current_balance = parseFloat(this.current_user.balance)

    current_balance += parseFloat(amount)
    this.current_user.balance = current_balance
    console.log(this.current_user);

    let userRef = ref(this.database, "users/" + this.current_user.userId)
    set(userRef, this.current_user)

    return {
      status: true,
      message: "Deposit successful",
      data: this.current_user
    }
  }


  performWithdrawal(amount) {
    if (!this.current_user) {
      return {
        status: false
      }
    }

    if (!pin){
      return{
        status: false,
        message: "Incorrect password"
      }
    }

    if (amount < 1) {
      return {
        status: false,
        message: "Invalid amount"
      }
    }
    else if (amount > this.current_user.balance) {
      return {
        status: false,
        message: "Insufficient fund"
      }
    }

    let current_balance = parseFloat(this.current_user.balance)

    current_balance -= parseFloat(amount)
    this.current_user.balance = current_balance
    console.log(this.current_user);

    let userRef = ref(this.database, "users/" + this.current_user.userId)
    set(userRef, this.current_user)

    return {
      status: true,
      message: "Withdrawal successful",
      data: this.current_user
    }
  }

  getUserByAccount(recipient_acct) {
    let recipient = new Promise((resolve) => {
      const userRef = ref(this.database, "users/")
      onValue(userRef, (snapshot) => {
        const data = snapshot.val()
        let allusers = Object.values(data)
        let res = allusers.find(user => user.account_no == recipient_acct)
        resolve(res)
      })
    })
    return recipient
  }

  performTransfer(recipient, amount) {
    if (amount == null|| amount < 1) {
      return {
        status: false,
        message: "Insufficient funds"
      }
    }

    if (!pin){
      return{
        status: false,
        message: "Incorrect password"
      }
    }

    if (amount > this.current_user.balance){
      return {
        status: false, 
        message: "Insufficient funds"
      }
    }

    if(recipient.account_no === this.current_user.account_no){
      return {
        status: false,
        message: "Can't transfer to self"
      }
    }

    let recipient_balance = parseFloat(recipient.balance)
    recipient_balance += parseFloat(amount)

    recipient.balance = recipient_balance
    this.current_user.balance -= parseFloat(amount)

    let recipient_ref = ref(this.database, "users/" + recipient.userId)
    set(recipient_ref, recipient)

    let userRef = ref(this.database, "users/" + this.current_user.userId)
    set(userRef, this.current_user)

    return{
      status: true,
      message: "Transaction successful",
      data: this.current_user
    }

  }






















}
