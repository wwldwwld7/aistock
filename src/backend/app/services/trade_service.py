from sqlalchemy.orm import Session
from app.models.trade import Trade
from app.models.account import Account
from app.models.portfolio import Portfolio

# Default fee rate (0.015% for Korean stock market)
DEFAULT_FEE_RATE = 0.00015


def calculate_fee(total_amount: float, fee_rate: float = DEFAULT_FEE_RATE) -> float:
    return round(total_amount * fee_rate, 2)


def execute_trade(db: Session, trade_data: dict) -> Trade:
    """Execute a trade: validate balance, create trade record, update portfolio."""
    account = db.query(Account).filter(Account.id == trade_data["account_id"]).first()
    if not account:
        raise ValueError("Account not found")

    total_amount = trade_data["price"] * trade_data["quantity"]
    fee = trade_data.get("fee") or calculate_fee(total_amount)

    if trade_data["trade_type"] == "buy":
        required = total_amount + fee
        if account.available_balance < required:
            raise ValueError(f"Insufficient balance. Required: {required}, Available: {account.available_balance}")
        account.available_balance -= required
        account.invested_amount += total_amount
    elif trade_data["trade_type"] == "sell":
        # Check portfolio holdings
        portfolio = db.query(Portfolio).filter(
            Portfolio.account_id == trade_data["account_id"],
            Portfolio.stock_symbol == trade_data["stock_symbol"]
        ).first()
        if not portfolio or portfolio.quantity < trade_data["quantity"]:
            raise ValueError("Insufficient holdings for sell order")
        account.available_balance += (total_amount - fee)
        account.invested_amount -= (portfolio.avg_buy_price * trade_data["quantity"])

    # Create trade record
    trade = Trade(
        account_id=trade_data["account_id"],
        stock_symbol=trade_data["stock_symbol"],
        stock_name=trade_data["stock_name"],
        trade_type=trade_data["trade_type"],
        quantity=trade_data["quantity"],
        price=trade_data["price"],
        total_amount=total_amount,
        fee=fee,
        trade_source=trade_data.get("trade_source", "manual"),
        strategy_name=trade_data.get("strategy_name"),
        status="completed"
    )
    db.add(trade)

    # Update portfolio
    _update_portfolio_after_trade(db, trade_data, total_amount)

    db.commit()
    db.refresh(trade)
    return trade


def _update_portfolio_after_trade(db: Session, trade_data: dict, total_amount: float):
    """Update portfolio after a trade execution."""
    portfolio = db.query(Portfolio).filter(
        Portfolio.account_id == trade_data["account_id"],
        Portfolio.stock_symbol == trade_data["stock_symbol"]
    ).first()

    if trade_data["trade_type"] == "buy":
        if portfolio:
            # Update existing position
            new_total_qty = portfolio.quantity + trade_data["quantity"]
            old_cost = portfolio.avg_buy_price * portfolio.quantity
            new_cost = old_cost + total_amount
            portfolio.avg_buy_price = round(new_cost / new_total_qty, 2) if new_total_qty > 0 else 0
            portfolio.quantity = new_total_qty
            portfolio.current_price = trade_data["price"]
            portfolio.total_value = trade_data["price"] * new_total_qty
            if portfolio.avg_buy_price > 0:
                portfolio.profit_rate = round(
                    (trade_data["price"] - portfolio.avg_buy_price) / portfolio.avg_buy_price * 100, 2
                )
        else:
            # Create new position
            new_portfolio = Portfolio(
                account_id=trade_data["account_id"],
                stock_symbol=trade_data["stock_symbol"],
                stock_name=trade_data["stock_name"],
                quantity=trade_data["quantity"],
                avg_buy_price=trade_data["price"],
                current_price=trade_data["price"],
                total_value=total_amount,
                profit_rate=0.0
            )
            db.add(new_portfolio)
    elif trade_data["trade_type"] == "sell":
        if portfolio:
            portfolio.quantity -= trade_data["quantity"]
            if portfolio.quantity <= 0:
                db.delete(portfolio)
            else:
                portfolio.current_price = trade_data["price"]
                portfolio.total_value = trade_data["price"] * portfolio.quantity
                if portfolio.avg_buy_price > 0:
                    portfolio.profit_rate = round(
                        (trade_data["price"] - portfolio.avg_buy_price) / portfolio.avg_buy_price * 100, 2
                    )
