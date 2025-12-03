"""
Sample Python code with memory leak issues.
This file demonstrates unclosed file handles and resource leaks.
"""

def read_config_file(filename):
    """Read configuration from file - has memory leak!"""
    file = open(filename, 'r')
    config = file.read()
    # BUG: File handle never closed!
    return config


def process_logs(log_directory):
    """Process multiple log files - leaks file handles!"""
    import os
    results = []
    
    for filename in os.listdir(log_directory):
        if filename.endswith('.log'):
            # BUG: Opening files in loop without closing
            f = open(os.path.join(log_directory, filename), 'r')
            lines = f.readlines()
            results.extend(lines)
            # File handle never closed!
    
    return results


def write_report(data, output_file):
    """Write report to file - another leak!"""
    file = open(output_file, 'w')
    file.write("Report Header\n")
    file.write("=" * 50 + "\n")
    
    for item in data:
        file.write(f"{item}\n")
    
    # BUG: File not closed, especially problematic if exception occurs
    return True


class DataProcessor:
    """Class that holds file handles - resource leak!"""
    
    def __init__(self, input_file):
        # BUG: File opened but never closed, even when object is destroyed
        self.file = open(input_file, 'r')
        self.data = []
    
    def process(self):
        """Process data from file"""
        for line in self.file:
            self.data.append(line.strip())
        return self.data
    
    # Missing __del__ or context manager implementation!


if __name__ == "__main__":
    # Usage that demonstrates the leaks
    config = read_config_file('config.txt')
    logs = process_logs('/var/logs')
    write_report(logs, 'report.txt')
    
    processor = DataProcessor('data.txt')
    results = processor.process()
    # processor.file still open!
