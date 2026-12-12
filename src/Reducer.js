export default function timerReducer (state = { timer: 60 }, action) {
    switch(action.type) {
        case 'SETTIMER':
            return {
                ...state,
                timer: Math.max(0, action.timer)
            };
        default:
            return state;
    }
};