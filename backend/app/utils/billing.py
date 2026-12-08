from calendar import monthrange
from datetime import date, timedelta


def add_months_clamped(start_date: date, months: int) -> date:
    """
    Add months while keeping the original day where possible.
    If the target month doesn't have that day, use its last day.
    """
    month_index = start_date.month - 1 + months

    year = start_date.year + month_index // 12
    month = month_index % 12 + 1

    last_day = monthrange(year, month)[1]
    day = min(start_date.day, last_day)

    return date(year, month, day)


def get_billing_period(
    allocation_start: date,
    cycle_number: int
) -> tuple[date, date]:
    """
    Returns the start and end dates for a billing cycle.
    cycle_number starts from 0.
    """
    if cycle_number < 0:
        raise ValueError("Cycle number cannot be negative")

    billing_start = add_months_clamped(allocation_start, cycle_number)

    next_billing_start = add_months_clamped(
        allocation_start,
        cycle_number + 1
    )

    billing_end = next_billing_start - timedelta(days=1)

    return billing_start, billing_end


def get_next_cycle_number(
    allocation_start: date,
    previous_billing_start: date
) -> int:
    """
    Calculates the next cycle number using the previous invoice's
    billing start date.
    """
    month_difference = (
        (previous_billing_start.year - allocation_start.year) * 12
        + previous_billing_start.month
        - allocation_start.month
    )

    return month_difference + 1

def get_cycle_number(
    allocation_start: date,
    billing_start: date
) -> int:

    return (
        (billing_start.year - allocation_start.year) * 12
        + billing_start.month
        - allocation_start.month
    )