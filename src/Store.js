import { configureStore } from "@reduxjs/toolkit";
import timerReducer from "./Reducer";

const store = configureStore({
    reducer: timerReducer,
});

export default store;