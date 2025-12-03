"""
Sample Python code with legacy patterns.
This file demonstrates old-style Python code that could be modernized.
"""

# BUG: Using old-style string formatting instead of f-strings
def format_user_info(name, age, email):
    """Format user information - uses old % formatting"""
    return "Name: %s, Age: %d, Email: %s" % (name, age, email)


# BUG: Not using context managers for file operations
def read_and_process_file(filename):
    """Read file without context manager"""
    file = open(filename, 'r')
    data = file.read()
    file.close()  # Manual close instead of 'with' statement
    return data.upper()


# BUG: Using mutable default argument
def add_item_to_list(item, items=[]):
    """Dangerous mutable default argument!"""
    items.append(item)
    return items


# BUG: Old-style class without inheriting from object (Python 2 style)
class OldStyleUser:
    """Old-style class definition"""
    
    def __init__(self, name, age):
        self.name = name
        self.age = age
    
    # BUG: Not using @property decorator
    def get_name(self):
        return self.name
    
    def set_name(self, name):
        self.name = name
    
    def get_age(self):
        return self.age
    
    def set_age(self, age):
        self.age = age


# BUG: Not using list comprehension
def get_even_numbers(numbers):
    """Get even numbers - uses old-style loop"""
    result = []
    for num in numbers:
        if num % 2 == 0:
            result.append(num)
    return result


# BUG: Not using enumerate
def print_with_index(items):
    """Print items with index - manual counter"""
    index = 0
    for item in items:
        print(str(index) + ": " + str(item))
        index = index + 1


# BUG: Using dict.has_key() which was removed in Python 3
def check_key_old_style(dictionary, key):
    """Check if key exists - old Python 2 style"""
    # This would fail in Python 3, but shows legacy pattern
    # return dictionary.has_key(key)
    # Using workaround that's still not ideal:
    if key in dictionary.keys():  # .keys() is unnecessary
        return True
    return False


# BUG: Not using with statement for multiple resources
def copy_file_contents(source, destination):
    """Copy file without proper resource management"""
    source_file = open(source, 'r')
    dest_file = open(destination, 'w')
    
    content = source_file.read()
    dest_file.write(content)
    
    source_file.close()
    dest_file.close()


# BUG: Using string concatenation in loop
def build_html_table(rows):
    """Build HTML table - inefficient string concatenation"""
    html = "<table>"
    for row in rows:
        html = html + "<tr>"
        for cell in row:
            html = html + "<td>" + str(cell) + "</td>"
        html = html + "</tr>"
    html = html + "</table>"
    return html


# BUG: Not using dict.get() with default
def get_config_value(config, key):
    """Get config value with default - old style"""
    if key in config:
        return config[key]
    else:
        return None


# BUG: Manual iteration instead of zip
def combine_lists(list1, list2):
    """Combine two lists - manual indexing"""
    result = []
    for i in range(len(list1)):
        result.append((list1[i], list2[i]))
    return result


# BUG: Not using any() or all()
def check_all_positive(numbers):
    """Check if all numbers are positive - manual loop"""
    for num in numbers:
        if num <= 0:
            return False
    return True


def check_any_negative(numbers):
    """Check if any number is negative - manual loop"""
    for num in numbers:
        if num < 0:
            return True
    return False


# BUG: Using type() for type checking instead of isinstance()
def process_value(value):
    """Process value based on type - wrong type checking"""
    if type(value) == int:
        return value * 2
    elif type(value) == str:
        return value.upper()
    elif type(value) == list:
        return len(value)
    else:
        return None


# BUG: Not using pathlib for file paths
def join_paths(directory, filename):
    """Join file paths - manual string concatenation"""
    import os
    # Should use pathlib.Path instead
    return directory + os.sep + filename


# BUG: Using exec() - dangerous and outdated
def execute_dynamic_code(code_string):
    """Execute dynamic code - dangerous practice"""
    exec(code_string)  # Security risk!


# BUG: Global variable modification
counter = 0

def increment_counter():
    """Modify global variable - bad practice"""
    global counter
    counter = counter + 1
    return counter


# BUG: Not using dataclasses or named tuples
class Point:
    """Simple data container - should use dataclass"""
    def __init__(self, x, y):
        self.x = x
        self.y = y
    
    def __repr__(self):
        return "Point(%s, %s)" % (self.x, self.y)
    
    def __eq__(self, other):
        return self.x == other.x and self.y == other.y


# BUG: Not using context manager protocol
class DatabaseConnection:
    """Database connection without context manager"""
    
    def __init__(self, connection_string):
        self.connection_string = connection_string
        self.connected = False
    
    def connect(self):
        """Manual connect"""
        print("Connecting to database...")
        self.connected = True
    
    def disconnect(self):
        """Manual disconnect"""
        print("Disconnecting from database...")
        self.connected = False
    
    def query(self, sql):
        """Execute query"""
        if not self.connected:
            raise Exception("Not connected!")
        return []


if __name__ == "__main__":
    # Usage examples showing legacy patterns
    info = format_user_info("John", 30, "john@example.com")
    print(info)
    
    numbers = [1, 2, 3, 4, 5, 6]
    evens = get_even_numbers(numbers)
    print(evens)
    
    # Demonstrating mutable default argument bug
    list1 = add_item_to_list("a")
    list2 = add_item_to_list("b")  # Will contain both "a" and "b"!
    print(list1, list2)
